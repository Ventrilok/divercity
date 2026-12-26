export const frSightings = {
  sightings: {
    confirm: "Je l'ai vue",
    // Under the icon: short, as five stand side by side.
    word: "Vue",
    // Above the day alone, on the whole sheet.
    last: "Dernière vue",
    // The badge, on two lines beside the depth.
    seen: (day: string) => `Vue le ${day}`,
    byDivers: (count: number) => `par ${count} plongeur${count > 1 ? "s" : ""}`,
    never: "Jamais revue",
    since: (day: string) => `depuis le ${day}`,
    byYou: (day: string) => `Vue par vous le ${day}`,
    limited:
      "Vous avez confirmé 30 épingles en 24 heures, c'est le maximum. Réessayez un peu plus tard.",
    signedOut: "Votre session a expiré. Reconnectez-vous, puis recommencez.",
  },
};
