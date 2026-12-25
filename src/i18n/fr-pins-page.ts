const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? "s" : ""}`;

export const frPinsPage = {
  pinsPage: {
    summary: (site: string, count: number, measured: number) =>
      `${site} · ${plural(count, "épingle")}` +
      (measured > 0
        ? `, dont ${plural(measured, "profondeur")} ${measured > 1 ? "mesurées" : "mesurée"} en plongée`
        : ""),
    lake: "Lac\u00a0:",
    site: "Site\u00a0:",
    allLakes: "Tous les lacs",
    // The sites whose entry lies outside every lake, such as on a river.
    noLake: "Hors lac",
    allSites: "Tous les sites",
    depth: "Profondeur\u00a0:",
    upTo: (depthM: number) => `jusqu'à ${depthM}\u00a0m`,
    anyDepth: "toutes",
    sort: "Trier\u00a0:",
    reverse: "Inverser l'ordre",
    orders: { updated: "Dernière mise à jour", name: "Nom", depth: "Profondeur" },
    columns: { name: "Nom", depth: "Profondeur", updated: "Mise à jour", actions: "Actions" },
    seeOnMap: "Voir sur la carte",
    seeOnMapNamed: (name: string) => `Voir sur la carte\u00a0: ${name}`,
    source: { measured: "mesurée", model: "estimée" },
    by: (name: string) => `par ${name}`,
  },
};
