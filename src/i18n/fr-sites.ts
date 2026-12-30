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
    // On the cards and on the whole sheet.
    deepestPin: "Épingle la plus profonde",
    // On the short card, right after the depth.
    // The way to the entry point, outside DiverCity: the name says where it leads.
    directions: "S'y rendre (Google Maps)",
    directionsWord: "S'y rendre",
    noDepth: "Aucune profondeur",
    // As a pin's line, with « site » in the masculine.
    modified: (day: string) => `Modifié le ${day}`,
    name: "Nom du site",
    lake: "Plan d'eau",
    lakeKinds: { lake: "Lacs", river: "Rivières", pond: "Étangs" },
    // On the site's sheet and in the search.
    lakeKind: { lake: "Lac", river: "Rivière", pond: "Étang" },
    noDepthMap: "Pas de carte des profondeurs",
    siteCount: (count: number) => `${count} site${count > 1 ? "s" : ""}`,
    lakeNotListed: "Mon plan d'eau n'est pas dans la liste",
    lakeToChoose: "À choisir",
    lakeReading: "Lecture…",
    lakeSuggested: "Proposé d'après la carte, à vérifier.",
    lakeMissing: "Choisissez un plan d'eau, ou la dernière ligne de la liste s'il n'y est pas.",
    // The entry point came onto another mapped lake than the chosen one, which stays.
    lakeElsewhere: (name: string) =>
      `D'après la carte, le point d'entrée est maintenant ici\u00a0: ${name}. Vérifiez le plan d'eau choisi.`,
    lakesUnread:
      "La liste des plans d'eau n'a pas pu être lue. Vous pouvez quand même enregistrer le site.",
    unknownLake: "Ce plan d'eau n'existe plus. Choisissez-en un autre.",
    description: "Description",
    // The two parts of the sheet that hold the practical facts.
    gettingThere: "Y aller",
    divingHere: "Pour plonger ici",
    facts: {
      wayIn: "Mise à l'eau",
      fromShore: "Du bord",
      byBoat: "En bateau",
      level: "Difficulté",
      // The site in good conditions. The definition always shows with the choice: a level too low is a safety risk.
      levels: {
        beginner: {
          name: "Débutant",
          definition: "Pas besoin de descendre sous 20\u00a0m. Mise à l'eau facile, sans courant.",
        },
        intermediate: {
          name: "Intermédiaire",
          definition: "Jusqu'à 30\u00a0m, ou forte pente, ou orientation difficile.",
        },
        advanced: {
          name: "Avancé",
          definition:
            "Au-delà de 30\u00a0m, ou courant, accès difficile, ou épave dans laquelle on peut entrer.",
        },
      },
      levelUnknown: "Je ne sais pas",
      // On the sheet, after the level: shows its definition.
      why: "Pourquoi\u00a0?",
      accessNote: "Accès et parking",
      entryNote: "Où entrer dans l'eau",
      dangers: "Dangers",
    },
    // The last part of the sheet, always there: the numbers to call from the site, by country.
    emergency: {
      title: "En cas d'accident",
      services: { "144": "Ambulance", "1414": "Rega", "112": "Urgences" },
    },
    // The nearest useful places, from OpenStreetMap.
    places: {
      kinds: {
        defibrillator: "Défibrillateur",
        parking: "Parking",
        toilets: "Toilettes",
        // A bus or tram stop, or a station.
        stop: "Transports publics",
      },
      // Written in OpenStreetMap; the days and the months come from the browser.
      hours: {
        always: "Jour et nuit",
        unknown: "Horaires inconnus",
        closed: "fermé",
        holidays: "jours fériés",
        schoolHolidays: "vacances scolaires",
      },
      // Before « OpenStreetMap », a link, and the month.
      source: "Distances à vol d'oiseau. Source\u00a0:",
      unread:
        "Les lieux proches (défibrillateur, parking, toilettes, transports publics) n'ont pas pu être lus.",
    },
    save: "Enregistrer",
    cancel: "Annuler",
    movePrompt: "Faites glisser la carte pour amener le rond sur le nouveau point d'entrée.",
    confirmRemove: "Supprimer ce site\u00a0? Il ne pourra pas être remis en ligne.",
    taken: "Un autre site porte déjà ce nom sur ce plan d'eau, ou parmi les sites sans plan d'eau.",
    // The new entry would leave pins of the site more than 1 km away.
    stranded: (count: number) =>
      count > 1
        ? `${count} épingles seraient à plus de 1\u00a0km du nouveau point d'entrée.`
        : "1 épingle serait à plus de 1\u00a0km du nouveau point d'entrée.",
    inUse: "Ce site a encore des épingles en ligne : il ne peut pas être supprimé.",
    limited: "Trop de modifications de sites en peu de temps. Réessayez dans quelques minutes.",
    failed: "Enregistrement impossible. Réessayez dans un moment.",
    refused:
      "Vérifiez le nom (1 à 80 caractères, sans caractère invisible), la description (2 000 caractères au plus) et les textes sur l'accès, l'entrée dans l'eau et les dangers (500 caractères au plus chacun).",
    signedOut: "Votre session a expiré. Reconnectez-vous, puis recommencez.",
    conflict: "Ce site a changé entre-temps. Vérifiez-le avant de recommencer.",
  },
};
