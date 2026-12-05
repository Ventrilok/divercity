import type { Pin } from "../data/pin-row";

const byName = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

export function sortedByName(pins: readonly Pin[]): Pin[] {
  return [...pins].sort((a, b) => byName.compare(a.name, b.name));
}
