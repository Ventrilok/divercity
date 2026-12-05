import type { Pin, PinType } from "../data/pin-row";

const byName = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

export function sortedByName(pins: readonly Pin[]): Pin[] {
  return [...pins].sort((a, b) => byName.compare(a.name, b.name));
}

export function visiblePins(pins: readonly Pin[], types: ReadonlySet<PinType>): Pin[] {
  return sortedByName(pins.filter((pin) => types.has(pin.type)));
}
