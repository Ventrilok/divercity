import { PIN_SELECT, pinFromRow, type Pin } from "./pin-row";
import { supabase } from "./supabase";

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
