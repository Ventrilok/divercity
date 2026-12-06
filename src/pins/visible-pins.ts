import type { Pin, PinType } from "../data/pin-row";

const byName = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

export function sortedByName(pins: readonly Pin[]): Pin[] {
  return [...pins].sort((a, b) => byName.compare(a.name, b.name));
}

export function visiblePins(pins: readonly Pin[], types: ReadonlySet<PinType>): Pin[] {
  return sortedByName(pins.filter((pin) => types.has(pin.type)));
}

export function countByType(pins: readonly Pin[]): ReadonlyMap<PinType, number> {
  const counts = new Map<PinType, number>();
  for (const pin of pins) counts.set(pin.type, (counts.get(pin.type) ?? 0) + 1);
  return counts;
}
