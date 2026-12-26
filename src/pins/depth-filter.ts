import type { Pin } from "../data/pin-row";

// To the tenth, as the database keeps it, then to the metre: 20.4 counts as 20 m.
const wholeDepthM = (depthM: number) => Math.round(Math.round(depthM * 10) / 10);

/** The depth of the deepest pin, as shown; 0 when no pin has one. */
export function deepestShownM(pins: readonly Pin[]): number {
  return Math.max(0, ...pins.map(({ depthM }) => wholeDepthM(depthM ?? 0)));
}

/** The pins at the limit or less; those without a depth only when there is no limit. */
export function upToDepth(pins: readonly Pin[], maxM: number | null): readonly Pin[] {
  if (maxM === null) return pins;
  return pins.filter(({ depthM }) => depthM !== null && wholeDepthM(depthM) <= maxM);
}
