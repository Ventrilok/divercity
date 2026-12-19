import { lakeFromRow, type Lake } from "./lake-row";
import { supabase } from "./supabase";

/** The lakes the map draws and the search finds, or null when the database cannot be read. */
export async function listLakes(): Promise<Lake[] | null> {
  const columns = "id, name, tiles_url, bounds";
  const { data, error } = await supabase.from("lakes").select(columns).order("name");
  if (error) return null;
  return data.map(lakeFromRow);
}
