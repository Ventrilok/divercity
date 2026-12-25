import { ewktPoint } from "../lib/ewkb";
import { PIN_SELECT, pinFromRow, pinWriteResult, type Pin, type PinFields } from "./pin-row";
import { supabase } from "./supabase";
import { writeResult, type WriteResult } from "./write-result";

/** Every live pin of every lake, or null when the database cannot be read. Rows with an unreadable position are left out. */
export async function listPins(): Promise<Pin[] | null> {
  const { data, error } = await supabase.from("pins").select(PIN_SELECT).is("deleted_at", null);
  if (error) return null;
  return data.flatMap((row) => pinFromRow(row) ?? []);
}

function rowOf(fields: PinFields) {
  return {
    site_id: fields.siteId,
    name: fields.name,
    type: fields.type,
    geom: ewktPoint(fields.point),
    depth_m: fields.depthM,
    // The database still ties a source to a depth, though nothing reads it: it goes with the column.
    depth_source: fields.depthM === null ? null : ("model" as const),
    note: fields.note,
  };
}

/** Writes a new pin and gives it back whole; a network failure is a failed write, not an exception. */
export async function createPin(fields: PinFields): Promise<WriteResult<Pin>> {
  try {
    const { data, error, status } = await supabase
      .from("pins")
      .insert(rowOf(fields))
      .select(PIN_SELECT);
    return pinWriteResult(writeResult({ error, status, rows: data }));
  } catch {
    return { status: "failed" };
  }
}

/** Changes a pin only if nobody changed it since the diver read it: no row written means a conflict. */
async function guardedUpdate(
  pin: Pin,
  change: ReturnType<typeof rowOf> | { deleted_at: string | null },
): Promise<WriteResult<Pin>> {
  try {
    const { data, error, status } = await supabase
      .from("pins")
      .update(change)
      .eq("id", pin.id)
      .eq("updated_at", pin.updatedAt)
      .select(PIN_SELECT);
    return pinWriteResult(writeResult({ error, status, rows: data }));
  } catch {
    return { status: "failed" };
  }
}

export function updatePin(pin: Pin, fields: PinFields): Promise<WriteResult<Pin>> {
  return guardedUpdate(pin, rowOf(fields));
}

/** Takes a pin offline; it stays in the database. The trigger stamps the real deletion time, so the client clock is never stored. */
export function removePin(pin: Pin): Promise<WriteResult<Pin>> {
  return guardedUpdate(pin, { deleted_at: new Date().toISOString() });
}

/** Puts a pin back online; the database lets a diver do it only for a pin they deleted last. */
export function restorePin(pin: Pin): Promise<WriteResult<Pin>> {
  return guardedUpdate(pin, { deleted_at: null });
}

/** The pins this diver deleted and that are still offline, the latest first; null when unreadable. */
export async function listMyDeletedPins(userId: string): Promise<Pin[] | null> {
  const { data, error } = await supabase
    .from("pins")
    .select(PIN_SELECT)
    .eq("updated_by", userId)
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false });
  if (error) return null;
  return data.flatMap((row) => pinFromRow(row) ?? []);
}
