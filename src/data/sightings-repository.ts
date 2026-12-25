import { supabase } from "./supabase";
import { writeResult, type WriteResult } from "./write-result";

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

/** When the diver of the session saw each pin, by its id: the database gives back only their own rows. */
export async function listMySightings(): Promise<ReadonlyMap<string, string> | null> {
  const { data, error } = await supabase.from("pin_sightings").select("pin_id, seen_at");
  if (error) return null;
  return new Map(data.map(({ pin_id, seen_at }) => [pin_id, seen_at]));
}

/** « Je l'ai vue »: the database dates it and signs it with the diver of the session. */
export async function confirmSighting(pinId: string): Promise<WriteResult> {
  try {
    const { error, status } = await supabase.rpc("confirm_sighting", { pin: pinId });
    return writeResult({ error, status, rows: [{ id: pinId }] });
  } catch {
    return { status: "failed" };
  }
}
