import { supabase } from "./supabase";

/** What everyone may know of a pin's sightings. */
export type Sighting = {
  divers: number;
  /** `null` for a pin nobody has seen. */
  lastSeenAt: string | null;
  /** The day the count starts: with no sighting, « Jamais revue depuis le … ». */
  since: string;
};

// The generated type leaves out that the date is null for a pin never seen.
type CountRow = { pin_id: string; divers: number; last_seen_at: string | null; since: string };

/** The sightings of every live pin by its id, or null when they cannot be read. */
export async function listSightings(): Promise<ReadonlyMap<string, Sighting> | null> {
  const { data, error } = await supabase.rpc("pin_sighting_counts");
  if (error) return null;
  return new Map(
    data.map(({ pin_id, divers, last_seen_at, since }: CountRow) => [
      pin_id,
      { divers, lastSeenAt: last_seen_at, since },
    ]),
  );
}
