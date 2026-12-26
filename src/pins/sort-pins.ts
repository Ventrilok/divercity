import type { Pin } from "../data/pin-row";
import { byName } from "./visible-pins";

export type PinOrder = "updated" | "name" | "depth" | "seen";
export type PinSorting = { order: PinOrder; reversed: boolean };

/** When a diver last saw the pin; `null` if never. */
type SeenAt = (pin: Pin) => string | null;

// The first direction of each: the latest change and the latest sighting first; by name, as the list reads; shallow
// first.
const comparisons = (seenAt: SeenAt): Record<PinOrder, (a: Pin, b: Pin) => number> => ({
  updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
  name: byName,
  depth: (a, b) => (a.depthM ?? 0) - (b.depthM ?? 0),
  seen: (a, b) => (seenAt(b) ?? "").localeCompare(seenAt(a) ?? ""),
});

/** Pins that tie stay in the order of their names, and pins without the value sorted by come last, both ways. */
export function sortPins(
  pins: readonly Pin[],
  { order, reversed }: PinSorting,
  seenAt: SeenAt,
): Pin[] {
  const sign = reversed ? -1 : 1;
  const compare = comparisons(seenAt)[order];
  const lacks = (pin: Pin) =>
    Number((order === "depth" && pin.depthM === null) || (order === "seen" && !seenAt(pin)));
  return [...pins].sort((a, b) => lacks(a) - lacks(b) || sign * compare(a, b) || byName(a, b));
}

/** The order in use, pressed again, turns round; another one starts in its first direction. */
export function pressedOrder(current: PinSorting, order: PinOrder): PinSorting {
  return { order, reversed: order === current.order && !current.reversed };
}

export function sortDirection({ order, reversed }: PinSorting): "ascending" | "descending" {
  return (order === "updated" || order === "seen") === reversed ? "ascending" : "descending";
}
