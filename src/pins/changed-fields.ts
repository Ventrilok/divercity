import type { Pin } from "../data/pin-row";

export type PinField = "name" | "type" | "position" | "depth" | "note";

/** The fields that differ between two versions of a pin, in the order of the form. */
export function changedFields(before: Pin, after: Pin): PinField[] {
  const changed: Record<PinField, boolean> = {
    name: before.name !== after.name,
    type: before.type !== after.type,
    position: before.point.lat !== after.point.lat || before.point.lon !== after.point.lon,
    depth: before.depthM !== after.depthM || before.depthSource !== after.depthSource,
    note: before.note !== after.note,
  };
  const order: PinField[] = ["name", "type", "position", "depth", "note"];
  return order.filter((field) => changed[field]);
}
