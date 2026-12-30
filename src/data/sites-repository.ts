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

// Left undefined, `lake_id` is not sent.
function rowOf({ name, description, entry, facts, lakeId }: SiteFields) {
  return {
    name,
    description,
    entry: ewktPoint(entry),
    from_shore: facts.fromShore,
    by_boat: facts.byBoat,
    level: facts.level,
    access_note: facts.accessNote,
    entry_note: facts.entryNote,
    dangers: facts.dangers,
    lake_id: lakeId,
  };
}

// The same database code refuses to delete a site that has pins and to save one on a water body that is gone.
const saveResult = (result: WriteResult): WriteResult =>
  result.status === "in-use" ? { status: "unknown-lake" } : result;

/** Creates a site. Saved, it gives the new site's id. */
export async function createSite(fields: SiteFields): Promise<WriteResult> {
  try {
    const { data, error, status } = await supabase.from("sites").insert(rowOf(fields)).select("id");
    return saveResult(writeResult({ error, status, rows: data }));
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

/** Writes the name, the description, the entry, the practical facts and, when given, the water body in one request. */
export async function updateSite(site: Site, fields: SiteFields): Promise<WriteResult> {
  return saveResult(await guardedUpdate(site, rowOf(fields)));
}

/** Takes a site offline for good: divers cannot bring it back. The trigger stamps the real deletion time. */
export function removeSite(site: Site): Promise<WriteResult> {
  return guardedUpdate(site, { deleted_at: new Date().toISOString() });
}
