export const frSightings = {
  sightings: {
    // The badge, on two lines beside the depth.
    seen: (day: string) => `Vue le ${day}`,
    byDivers: (count: number) => `par ${count} plongeur${count > 1 ? "s" : ""}`,
    never: "Jamais revue",
    since: (day: string) => `depuis le ${day}`,
  },
};
