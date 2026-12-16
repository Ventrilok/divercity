import type { LakeTiles } from "../lib/lake-tiles";
import { supabase } from "./supabase";

/** The lakes the map draws, or null when the database cannot be read. */
export async function listLakes(): Promise<LakeTiles[] | null> {
  const { data, error } = await supabase.from("lakes").select("id, name, tiles_url").order("name");
  if (error) return null;
  return data.map(({ id, name, tiles_url }) => ({ id, name, tilesUrl: tiles_url }));
}
