import type { Pin } from "../data/pin-row";
import type { SightingOf } from "./useSightings";

/** `mine`: what the signed-in diver has yet to see, without the pins they placed, which they cannot confirm. */
export type SeenChoice = "all" | "seen" | "never" | "mine";

export function filterBySeen(
  pins: readonly Pin[],
  choice: SeenChoice,
  sightingOf: SightingOf,
): readonly Pin[] {
  if (choice === "all") return pins;
  return pins.filter((pin) => {
    const { badge, mineAt, onToggle } = sightingOf(pin);
    if (choice === "mine") return onToggle !== null && mineAt === null;
    return badge?.seen === (choice === "seen");
  });
}
