import type { frSightings } from "./fr-sightings";

export const deSightings: typeof frSightings = {
  sightings: {
    // The badge, on two lines beside the depth.
    seen: (day: string) => `Gesehen am ${day}`,
    byDivers: (count: number) => `von ${count} Taucher${count === 1 ? "" : "n"}`,
    never: "Nicht mehr gesehen",
    since: (day: string) => `seit ${day}`,
  },
};
