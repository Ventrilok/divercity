import type { Pin } from "../data/pin-row";
import { byName } from "./visible-pins";

export type PinOrder = "updated" | "name" | "depth";
export type PinSorting = { order: PinOrder; reversed: boolean };

export const PIN_ORDERS: readonly PinOrder[] = ["updated", "name", "depth"];

// The first direction of each: the latest change first; by name, as the list reads; shallow first.
const COMPARE: Record<PinOrder, (a: Pin, b: Pin) => number> = {
  updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
  name: byName,
  depth: (a, b) => (a.depthM ?? 0) - (b.depthM ?? 0),
};

const withoutDepthLast = (a: Pin, b: Pin) => Number(a.depthM === null) - Number(b.depthM === null);

/** Pins that tie stay in the order of their names, whichever the direction. */
export function sortPins(pins: readonly Pin[], { order, reversed }: PinSorting): Pin[] {
  const sign = reversed ? -1 : 1;
  return [...pins].sort(
    (a, b) =>
      (order === "depth" && withoutDepthLast(a, b)) || sign * COMPARE[order](a, b) || byName(a, b),
  );
}

/** The order in use, pressed again, turns round; another one starts in its first direction. */
export function pressedOrder(current: PinSorting, order: PinOrder): PinSorting {
  return { order, reversed: order === current.order && !current.reversed };
}

export function sortDirection({ order, reversed }: PinSorting): "ascending" | "descending" {
  return (order === "updated") === reversed ? "ascending" : "descending";
}
