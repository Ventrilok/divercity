import type { frSightings } from "./fr-sightings";

export const deSightings: typeof frSightings = {
  sightings: {
    confirm: "Gesehen",
    confirmAgain: "Wieder gesehen",
    // Under the icon: short, as five stand side by side.
    word: "Gesehen",
    wordAgain: "Wieder",
    // The badge, on two lines beside the depth.
    seen: (day: string) => `Gesehen am ${day}`,
    byDivers: (count: number) => `von ${count} Taucher${count === 1 ? "" : "n"}`,
    never: "Nicht mehr gesehen",
    since: (day: string) => `seit ${day}`,
    byYou: (day: string) => `Von Ihnen gesehen am ${day}`,
    withdraw: "Zurückziehen",
    limited:
      "Sie haben in 24 Stunden 30 Pins bestätigt, das ist das Maximum. Versuchen Sie es etwas später erneut.",
    signedOut:
      "Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an und versuchen Sie es dann noch einmal.",
  },
};
