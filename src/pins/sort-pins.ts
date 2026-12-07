import type { Pin } from "../data/pin-row";

export type PinOrder = "updated" | "name" | "depth";

export const PIN_ORDERS: readonly PinOrder[] = ["updated", "name", "depth"];

const byName = (a: Pin, b: Pin) => a.name.localeCompare(b.name, "fr");

// The latest change first; by name, as the list reads; shallow first, pins without a depth last.
const COMPARE: Record<PinOrder, (a: Pin, b: Pin) => number> = {
  updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt) || byName(a, b),
  name: byName,
  depth: (a, b) => (a.depthM ?? Infinity) - (b.depthM ?? Infinity) || byName(a, b),
};

export function sortPins(pins: readonly Pin[], order: PinOrder): Pin[] {
  return [...pins].sort(COMPARE[order]);
}
