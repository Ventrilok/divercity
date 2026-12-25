import type { Pin } from "../data/pin-row";

/** The limit typed, in metres; `null`, no limit, while the field is empty or holds no number. */
export function depthLimit(typed: string): number | null {
  const value = typed.trim();
  return /^\d+([.,]\d*)?$/.test(value) ? Number(value.replace(",", ".")) : null;
}

// To the tenth, as the database keeps it, then to the metre: 20.4 counts as 20 m.
const wholeDepthM = (depthM: number) => Math.round(Math.round(depthM * 10) / 10);

/** The pins at the limit or less; those without a depth only when there is no limit. */
export function upToDepth(pins: readonly Pin[], maxM: number | null): readonly Pin[] {
  if (maxM === null) return pins;
  return pins.filter(({ depthM }) => depthM !== null && wholeDepthM(depthM) <= maxM);
}
