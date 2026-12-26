import type { frSightings } from "./fr-sightings";

export const enSightings: typeof frSightings = {
  sightings: {
    // The badge, on two lines beside the depth.
    seen: (day: string) => `Seen ${day}`,
    byDivers: (count: number) => `by ${count} diver${count === 1 ? "" : "s"}`,
    never: "Not seen",
    since: (day: string) => `since ${day}`,
  },
};
