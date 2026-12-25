import type { frSightings } from "./fr-sightings";

export const enSightings: typeof frSightings = {
  sightings: {
    confirm: "I've seen it",
    confirmAgain: "Seen it again",
    // Under the icon: short, as five stand side by side.
    word: "Seen",
    wordAgain: "Again",
    // The badge, on two lines beside the depth.
    seen: (day: string) => `Seen ${day}`,
    byDivers: (count: number) => `by ${count} diver${count === 1 ? "" : "s"}`,
    never: "Not seen",
    since: (day: string) => `since ${day}`,
    byYou: (day: string) => `Seen by you on ${day}`,
    withdraw: "Remove",
    limited: "You have confirmed 30 pins in 24 hours, the maximum. Try again a little later.",
    signedOut: "Your session has expired. Sign in again, then try again.",
  },
};
