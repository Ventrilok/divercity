export const frSightings = {
  sightings: {
    confirm: "Je l'ai vue",
    confirmAgain: "Je l'ai revue",
    // Under the icon: short, as five stand side by side.
    word: "Vue",
    wordAgain: "Revue",
    // The badge, on two lines beside the depth.
    seen: (day: string) => `Vue le ${day}`,
    byDivers: (count: number) => `par ${count} plongeur${count > 1 ? "s" : ""}`,
    never: "Jamais revue",
    since: (day: string) => `depuis le ${day}`,
    byYou: (day: string) => `Vue par vous le ${day}`,
    withdraw: "Retirer",
    limited:
      "Vous avez confirmé 30 épingles en 24 heures, c'est le maximum. Réessayez un peu plus tard.",
    signedOut: "Votre session a expiré. Reconnectez-vous, puis recommencez.",
  },
};
