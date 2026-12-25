import type { APIRequestContext } from "@playwright/test";
import type { PinType } from "../src/data/pin-row";
import { lv95ToWgs84, type Lv95 } from "../src/lib/coords";
import { ewktPoint } from "../src/lib/ewkb";
import type { Size } from "./divers";
import { supabaseEnv } from "./supabase";

export type TestPin = {
  name: string;
  type: PinType;
  at: Lv95;
  depthM?: number;
  note?: string;
  /** The `testPins` fixture defaults it to a test site of the test's own. */
  siteId?: string;
};

function headers(token: string) {
  return { apikey: supabaseEnv().publishableKey, Authorization: `Bearer ${token}` };
}

function firstId(rows: unknown): string | null {
  if (!Array.isArray(rows)) return null;
  const first: unknown = rows[0];
  if (typeof first !== "object" || first === null || !("id" in first)) return null;
  return typeof first.id === "string" ? first.id : null;
}

export async function createPinAs(
  request: APIRequestContext,
  token: string,
  pin: TestPin & { siteId: string },
): Promise<string> {
  const response = await request.post(`${supabaseEnv().url}/rest/v1/pins`, {
    headers: { ...headers(token), Prefer: "return=representation" },
    data: {
      site_id: pin.siteId,
      name: pin.name,
      type: pin.type,
      geom: ewktPoint(lv95ToWgs84(pin.at)),
      depth_m: pin.depthM ?? null,
      // The database still ties a source to a depth, though nothing reads it.
      depth_source: pin.depthM === undefined ? null : "model",
      note: pin.note ?? "",
    },
  });
  if (!response.ok()) {
    throw new Error(`Pin creation failed: ${response.status()} ${await response.text()}`);
  }
  const id = firstId(await response.json());
  if (!id) throw new Error("Pin creation returned no id");
  return id;
}

// The id of the live pin with this name; a test that saved a pin through the screen uses it to remove it.
export async function pinIdByName(
  request: APIRequestContext,
  token: string,
  name: string,
): Promise<string> {
  const response = await request.get(`${supabaseEnv().url}/rest/v1/pins`, {
    headers: headers(token),
    params: { deleted_at: "is.null", name: `eq.${name}`, select: "id" },
  });
  if (!response.ok()) throw new Error(`Pin read failed: ${response.status()}`);
  const id = firstId(await response.json());
  if (!id) throw new Error(`No pin named ${name}`);
  return id;
}

// Changes a live pin as another diver would.
export async function updatePinAs(
  request: APIRequestContext,
  token: string,
  id: string,
  patch: { name?: string; note?: string },
): Promise<void> {
  const response = await request.patch(
    `${supabaseEnv().url}/rest/v1/pins?id=eq.${id}&deleted_at=is.null`,
    { headers: headers(token), data: patch },
  );
  if (!response.ok()) throw new Error(`Pin update failed: ${response.status()}`);
}

// Confirms having seen a pin, as « Je l'ai vue » does.
export async function confirmSightingAs(
  request: APIRequestContext,
  token: string,
  pin: string,
): Promise<void> {
  const response = await request.post(`${supabaseEnv().url}/rest/v1/rpc/confirm_sighting`, {
    headers: headers(token),
    data: { pin },
  });
  if (!response.ok()) throw new Error(`Sighting failed: ${response.status()}`);
}

// Soft delete, filtered on deleted_at so a pin already deleted is left alone.
export async function removePinAs(
  request: APIRequestContext,
  token: string,
  id: string,
): Promise<void> {
  const response = await request.patch(
    `${supabaseEnv().url}/rest/v1/pins?id=eq.${id}&deleted_at=is.null`,
    { headers: headers(token), data: { deleted_at: new Date().toISOString() } },
  );
  if (!response.ok()) throw new Error(`Pin removal failed: ${response.status()}`);
}

// Soft-deletes the live test pins of one screen size left by runs that never reached their cleanup.
// Test names end with " <size> <13-digit timestamp>".
export async function removeStaleTestPins(
  request: APIRequestContext,
  token: string,
  size: Size,
): Promise<void> {
  const response = await request.patch(`${supabaseEnv().url}/rest/v1/pins`, {
    headers: headers(token),
    params: {
      deleted_at: "is.null",
      name: `match. ${size} [0-9]{13}$`,
    },
    data: { deleted_at: new Date().toISOString() },
  });
  if (!response.ok()) {
    throw new Error(`Stale pin removal failed: ${response.status()} ${await response.text()}`);
  }
}

// The id of the diver the token belongs to.
export function userIdOf(token: string): string {
  const payload: unknown = JSON.parse(
    atob((token.split(".")[1] ?? "").replace(/-/g, "+").replace(/_/g, "/")),
  );
  if (typeof payload !== "object" || payload === null || !("sub" in payload)) {
    throw new Error("The access token has no subject");
  }
  if (typeof payload.sub !== "string") throw new Error("The access token has no subject");
  return payload.sub;
}

// The pseudonym of the diver the token belongs to.
export async function pseudonymOf(request: APIRequestContext, token: string): Promise<string> {
  const response = await request.get(
    `${supabaseEnv().url}/rest/v1/profiles?id=eq.${userIdOf(token)}&select=display_name`,
    { headers: headers(token) },
  );
  if (!response.ok()) throw new Error(`Profile read failed: ${response.status()}`);
  const rows: unknown = await response.json();
  const first: unknown = Array.isArray(rows) ? rows[0] : null;
  if (typeof first !== "object" || first === null || !("display_name" in first)) {
    throw new Error("The diver has no profile");
  }
  if (typeof first.display_name !== "string") throw new Error("The diver has no profile");
  return first.display_name;
}

function fieldOf(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
}

export type Revision = { action: string; note: string; changedBy: string | null };

// The history of a pin, oldest first: what each version said and who wrote it.
export async function revisionsOf(
  request: APIRequestContext,
  token: string,
  pinId: string,
): Promise<Revision[]> {
  const response = await request.get(`${supabaseEnv().url}/rest/v1/pin_revisions`, {
    headers: headers(token),
    params: {
      pin_id: `eq.${pinId}`,
      order: "id.asc",
      select: "action,changed_by,snapshot",
    },
  });
  if (!response.ok()) throw new Error(`Revision read failed: ${response.status()}`);
  const rows: unknown = await response.json();
  if (!Array.isArray(rows)) throw new Error("Revision read returned no list");
  return rows.map((row: unknown) => {
    const action = fieldOf(row, "action");
    const note = fieldOf(fieldOf(row, "snapshot"), "note");
    const changedBy = fieldOf(row, "changed_by");
    if (typeof action !== "string" || typeof note !== "string")
      throw new Error("Unreadable revision");
    return { action, note, changedBy: typeof changedBy === "string" ? changedBy : null };
  });
}
