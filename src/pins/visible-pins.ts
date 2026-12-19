import type { Pin, PinType } from "../data/pin-row";

const collator = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

/** Names as French reads them, numbers by value (« Bouée 2 » before « Bouée 10 »); the same names by id, so the order holds. */
export function byName(a: Pin, b: Pin): number {
  return collator.compare(a.name, b.name) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function sortedByName(pins: readonly Pin[]): Pin[] {
  return [...pins].sort(byName);
}

export function visiblePins(pins: readonly Pin[], types: ReadonlySet<PinType>): Pin[] {
  return sortedByName(pins.filter((pin) => types.has(pin.type)));
}

/** The pins shown on the map, the chosen one included even when its type is filtered out. */
export function withChosen(shown: readonly Pin[], chosen: Pin | null): readonly Pin[] {
  return !chosen || shown.includes(chosen) ? shown : [...shown, chosen];
}

export function countByType(pins: readonly Pin[]): ReadonlyMap<PinType, number> {
  const counts = new Map<PinType, number>();
  for (const pin of pins) counts.set(pin.type, (counts.get(pin.type) ?? 0) + 1);
  return counts;
}
