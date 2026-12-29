import { lakeFromRow, type Lake } from "./lake-row";
import { supabase } from "./supabase";

/** Every water body, with or without a depth map, or null when the database cannot be read. */
export async function listLakes(): Promise<Lake[] | null> {
  const columns = "id, name, name_de, name_en, kind, tiles_url, bounds";
  const { data, error } = await supabase.from("lakes").select(columns).order("name");
  if (error) return null;
  return data.map(lakeFromRow);
}
