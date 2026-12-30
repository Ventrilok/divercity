import type { Wgs84 } from "../lib/coords";
import type { Enums } from "./database.types";
import { supabase } from "./supabase";

/** A useful place near a site, from OpenStreetMap: nobody checks it on the spot. */
export type Place = {
  kind: Enums<"place_kind">;
  /** The described location of a defibrillator, the name of a stop; empty when OpenStreetMap has none. */
  name: string;
  /** As written in OpenStreetMap; `null` when unknown. */
  openingHours: string | null;
  point: Wgs84;
  distanceM: number;
  /** The day it was read from OpenStreetMap, such as 2026-12-28. */
  collectedOn: string;
};

/** The nearest place of each kind around a site, or null when they cannot be read. */
export async function listNearestPlaces(siteId: string): Promise<Place[] | null> {
  try {
    const { data, error } = await supabase.rpc("nearest_places", { site: siteId });
    if (error) return null;
    return data.map(({ kind, name, lat, lon, ...row }) => {
      // The generated type leaves out that the hours can be null.
      const openingHours: string | null = row.opening_hours;
      const { distance_m: distanceM, collected_on: collectedOn } = row;
      return { kind, name, openingHours, point: { lat, lon }, distanceM, collectedOn };
    });
  } catch {
    return null;
  }
}
