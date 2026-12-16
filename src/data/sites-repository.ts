import { ewktPoint } from "../lib/ewkb";
import { SITE_SELECT, siteFromRow, type Site, type SiteFields } from "./site-row";
import { supabase } from "./supabase";
import { writeResult, type WriteResult } from "./write-result";

/** Every live site of every lake, by name, or null when the database cannot be read. */
export async function listSites(): Promise<Site[] | null> {
  const { data, error } = await supabase
    .from("sites")
    .select(SITE_SELECT)
    .is("deleted_at", null)
    .order("name");
  if (error) return null;
  return data.flatMap((row) => siteFromRow(row) ?? []);
}

function rowOf({ name, description, entry }: SiteFields) {
  return { name, description, entry: ewktPoint(entry) };
}

/** Creates a site; the database works out its lake from the entry point. Saved, it gives the new site's id. */
export async function createSite(fields: SiteFields): Promise<WriteResult> {
  try {
    const { data, error, status } = await supabase.from("sites").insert(rowOf(fields)).select("id");
    return writeResult({ error, status, rows: data });
  } catch {
    return { status: "failed" };
  }
}

type SiteChange = ReturnType<typeof rowOf> | { deleted_at: string };

/** Changes a site only if nobody changed it since the diver read it: no row written means a conflict. */
async function guardedUpdate(site: Site, change: SiteChange): Promise<WriteResult> {
  try {
    const { data, error, status } = await supabase
      .from("sites")
      .update(change)
      .eq("id", site.id)
      .eq("updated_at", site.updatedAt)
      .select("id");
    return writeResult({ error, status, rows: data });
  } catch {
    return { status: "failed" };
  }
}

/** Writes the name, the description and the entry in one request. */
export function updateSite(site: Site, fields: SiteFields): Promise<WriteResult> {
  return guardedUpdate(site, rowOf(fields));
}

/** Takes a site offline for good: divers cannot bring it back. The trigger stamps the real deletion time. */
export function removeSite(site: Site): Promise<WriteResult> {
  return guardedUpdate(site, { deleted_at: new Date().toISOString() });
}
