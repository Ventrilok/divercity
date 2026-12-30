import type { APIRequestContext } from "@playwright/test";
import { lv95ToWgs84, type Lv95, type Wgs84 } from "../src/lib/coords";
import { ewktPoint, pointFromEwkb } from "../src/lib/ewkb";
import type { Size } from "./divers";
import { supabaseEnv } from "./supabase";

function headers(token: string) {
  return { apikey: supabaseEnv().publishableKey, Authorization: `Bearer ${token}` };
}

function firstRow(rows: unknown): Record<string, unknown> | null {
  const first: unknown = Array.isArray(rows) ? rows[0] : null;
  return typeof first === "object" && first !== null ? { ...first } : null;
}

// Without a `lakeId`, the site has no water body: the database does not work it out from the entry point.
export async function createSiteAs(
  request: APIRequestContext,
  token: string,
  site: { name: string; at: Lv95; description?: string; lakeId?: string },
): Promise<string> {
  const response = await request.post(`${supabaseEnv().url}/rest/v1/sites`, {
    headers: { ...headers(token), Prefer: "return=representation" },
    data: {
      name: site.name,
      description: site.description ?? "",
      entry: ewktPoint(lv95ToWgs84(site.at)),
      lake_id: site.lakeId ?? null,
    },
  });
  if (!response.ok()) {
    throw new Error(`Site creation failed: ${response.status()} ${await response.text()}`);
  }
  const id = firstRow(await response.json())?.["id"];
  if (typeof id !== "string") throw new Error("Site creation returned no id");
  return id;
}

export async function siteIdByName(
  request: APIRequestContext,
  token: string,
  name: string,
): Promise<string> {
  const response = await request.get(`${supabaseEnv().url}/rest/v1/sites`, {
    headers: headers(token),
    params: { deleted_at: "is.null", name: `eq.${name}`, select: "id" },
  });
  if (!response.ok()) throw new Error(`Site read failed: ${response.status()}`);
  const id = firstRow(await response.json())?.["id"];
  if (typeof id !== "string") throw new Error(`No site named ${name}`);
  return id;
}

/** Changes some columns of a site as another diver would, whoever changed it last. */
export async function updateSiteAs(
  request: APIRequestContext,
  token: string,
  id: string,
  change: Record<string, unknown>,
): Promise<void> {
  const response = await request.patch(`${supabaseEnv().url}/rest/v1/sites?id=eq.${id}`, {
    headers: headers(token),
    data: change,
  });
  if (!response.ok()) throw new Error(`Site change failed: ${response.status()}`);
}

// Soft delete, filtered on deleted_at so a site already deleted is left alone.
export async function removeSiteAs(
  request: APIRequestContext,
  token: string,
  id: string,
): Promise<void> {
  const response = await request.patch(
    `${supabaseEnv().url}/rest/v1/sites?id=eq.${id}&deleted_at=is.null`,
    { headers: headers(token), data: { deleted_at: new Date().toISOString() } },
  );
  if (!response.ok()) throw new Error(`Site removal failed: ${response.status()}`);
}

const FACTS = ["from_shore", "by_boat", "level", "access_note", "entry_note", "dangers"];

export type SiteState = {
  name: unknown;
  description: unknown;
  entry: Wgs84 | null;
  lakeId: unknown;
  /** The practical facts, by column. */
  facts: Record<string, unknown>;
  deleted: boolean;
};

export async function siteStateOf(
  request: APIRequestContext,
  token: string,
  id: string,
): Promise<SiteState> {
  const response = await request.get(`${supabaseEnv().url}/rest/v1/sites`, {
    headers: headers(token),
    params: { id: `eq.${id}`, select: `name,description,entry,lake_id,deleted_at,${FACTS.join()}` },
  });
  if (!response.ok()) throw new Error(`Site read failed: ${response.status()}`);
  const row = firstRow(await response.json());
  if (!row) throw new Error(`No site ${id}`);
  const entry = row["entry"];
  return {
    name: row["name"],
    description: row["description"],
    entry: typeof entry === "string" ? pointFromEwkb(entry) : null,
    lakeId: row["lake_id"],
    facts: Object.fromEntries(FACTS.map((column) => [column, row[column]])),
    deleted: row["deleted_at"] !== null,
  };
}

// Soft-deletes the live test sites of one screen size left by runs that never reached their cleanup.
// Test names end with " <size> <13-digit timestamp>".
export async function removeStaleTestSites(
  request: APIRequestContext,
  token: string,
  size: Size,
): Promise<void> {
  const response = await request.patch(`${supabaseEnv().url}/rest/v1/sites`, {
    headers: headers(token),
    params: { deleted_at: "is.null", name: `match. ${size} [0-9]{13}$` },
    data: { deleted_at: new Date().toISOString() },
  });
  if (!response.ok()) {
    throw new Error(`Stale site removal failed: ${response.status()} ${await response.text()}`);
  }
}
