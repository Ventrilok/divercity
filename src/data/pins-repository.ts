import { ewktPoint } from "../lib/ewkb";
import { PIN_SELECT, pinFromRow, type Pin, type PinFields } from "./pin-row";
import { supabase } from "./supabase";
import { writeResult, type WriteResult } from "./write-result";

/** The live pins of a site, or null when the database cannot be read. Rows with an unreadable position are left out. */
export async function listPins(siteId: string): Promise<Pin[] | null> {
  const { data, error } = await supabase
    .from("pins")
    .select(PIN_SELECT)
    .eq("site_id", siteId)
    .is("deleted_at", null);
  if (error) return null;
  return data.flatMap((row) => pinFromRow(row) ?? []);
}

/** Writes a new pin; a network failure is a failed write, not an exception. */
export async function createPin(siteId: string, fields: PinFields): Promise<WriteResult> {
  try {
    const { data, error, status } = await supabase
      .from("pins")
      .insert({
        site_id: siteId,
        name: fields.name,
        type: fields.type,
        geom: ewktPoint(fields.point),
        depth_m: fields.depthM,
        depth_source: fields.depthSource,
        note: fields.note,
      })
      .select("id");
    return writeResult({ error, status, rows: data });
  } catch {
    return { status: "failed" };
  }
}
