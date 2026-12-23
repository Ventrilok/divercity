export const frSites = {
  sites: {
    kind: "Site de plongée",
    // The panel's name for a screen reader while it holds a site, as « Épingles » while it holds a pin.
    panelLabel: "Sites de plongée",
    // The ring at the centre of the map marks the entry point: the map, slid by a finger, the mouse or the arrow
    // keys, brings the entry under it.
    addPrompt: "Faites glisser la carte pour amener le rond sur le point d'entrée.",
    newTitle: "Nouveau site",
    editTitle: "Modifier le site",
    pinCount: (count: number) =>
      count === 0 ? "Aucune épingle" : `${count} épingle${count > 1 ? "s" : ""}`,
    // Sites close together on a map zoomed out share one label; a press zooms in.
    group: (sites: number) => `${sites} sites`,
    groupLabel: (sites: number, pins: number) =>
      `${sites} sites, ${pins === 0 ? "" : `${pins} épingle${pins > 1 ? "s" : ""}, `}agrandir`,
    // The link from a site to its pins, at least one.
    seePins: (count: number) => (count > 1 ? `Voir les ${count} épingles` : "Voir l'épingle"),
    maxDepthLabel: "Profondeur max",
    // On the short card, right after the depth.
    // The way to the entry point, outside DiverCity: the name says where it leads.
    directions: "S'y rendre (Google Maps)",
    directionsWord: "S'y rendre",
    noDepth: "Aucune profondeur",
    // As a pin's line, with « site » in the masculine.
    modified: (day: string, author: string | null) =>
      author ? `Modifié le ${day} par ${author}` : `Modifié le ${day}`,
    name: "Nom du site",
    description: "Description",
    save: "Enregistrer",
    cancel: "Annuler",
    movePrompt: "Faites glisser la carte pour amener le rond sur le nouveau point d'entrée.",
    confirmRemove: "Supprimer ce site\u00a0? Il ne pourra pas être remis en ligne.",
    taken: "Un autre site de ce lac, ou hors lac, porte déjà ce nom.",
    // The new entry would leave pins of the site more than 1 km away.
    stranded: (count: number) =>
      count > 1
        ? `${count} épingles seraient à plus de 1\u00a0km du nouveau point d'entrée.`
        : "1 épingle serait à plus de 1\u00a0km du nouveau point d'entrée.",
    inUse: "Ce site a encore des épingles en ligne : il ne peut pas être supprimé.",
    limited: "Trop de modifications de sites en peu de temps. Réessayez dans quelques minutes.",
    failed: "Enregistrement impossible. Réessayez dans un moment.",
    refused:
      "Vérifiez le nom (1 à 80 caractères, sans caractère invisible) et la description (2 000 caractères au plus).",
    signedOut: "Votre session a expiré. Reconnectez-vous, puis recommencez.",
    conflict: "Ce site a changé entre-temps. Vérifiez-le avant de recommencer.",
  },
};
