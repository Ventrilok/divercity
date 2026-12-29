const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? "s" : ""}`;

export const frPinsPage = {
  pinsPage: {
    summary: (site: string, count: number) => `${site} · ${plural(count, "épingle")}`,
    lake: "Plan d'eau\u00a0:",
    site: "Site\u00a0:",
    allLakes: "Tous",
    // The sites without a water body: nobody has said which.
    noLake: "Non précisé",
    allSites: "Tous les sites",
    depth: "Profondeur\u00a0:",
    upTo: (depthM: number) => `jusqu'à ${depthM}\u00a0m`,
    anyDepth: "toutes",
    seen: "Vue\u00a0:",
    seenChoices: {
      all: "Toutes",
      seen: "Déjà vues",
      never: "Jamais revues",
      mine: "Pas encore vues par moi",
    },
    sort: "Trier\u00a0:",
    reverse: "Inverser l'ordre",
    orders: {
      updated: "Dernière mise à jour",
      name: "Nom",
      depth: "Profondeur",
      seen: "Dernière vue",
    },
    columns: {
      name: "Nom",
      depth: "Profondeur",
      seen: "Vue",
      updated: "Mise à jour",
      actions: "Actions",
    },
    seeOnMap: "Voir sur la carte",
    seeOnMapNamed: (name: string) => `Voir sur la carte\u00a0: ${name}`,
    by: (name: string) => `par ${name}`,
  },
};
