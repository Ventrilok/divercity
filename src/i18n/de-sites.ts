import type { frSites } from "./fr-sites";

export const deSites: typeof frSites = {
  sites: {
    kind: "Tauchplatz",
    // The panel's name for a screen reader while it holds a site, as « Pins » while it holds a pin.
    panelLabel: "Tauchplätze",
    // The ring at the centre of the map marks the entry point: the map, slid by a finger, the mouse or the arrow
    // keys, brings the entry under it.
    addPrompt: "Ziehen Sie die Karte, bis der Kreis auf dem Einstieg liegt.",
    newTitle: "Neuer Tauchplatz",
    editTitle: "Tauchplatz bearbeiten",
    pinCount: (count: number) =>
      count === 0 ? "Keine Pins" : `${count} Pin${count === 1 ? "" : "s"}`,
    // Sites close together on a map zoomed out share one label; a press zooms in.
    group: (sites: number) => `${sites} Tauchplätze`,
    groupLabel: (sites: number, pins: number) =>
      `${sites} Tauchplätze, ${pins === 0 ? "" : `${pins} Pin${pins === 1 ? "" : "s"}, `}vergrössern`,
    // On the cards and on the whole sheet.
    deepestPin: "Tiefster Pin",
    // On the short card, right after the depth.
    // The way to the entry point, outside DiverCity: the name says where it leads.
    directions: "Route (Google Maps)",
    directionsWord: "Route",
    noDepth: "Keine Tiefe",
    // As a pin's line; German needs no gender agreement here.
    modified: (day: string) => `Geändert am ${day}`,
    name: "Name des Tauchplatzes",
    lake: "Gewässer",
    lakeKinds: { lake: "Seen", river: "Flüsse", pond: "Weiher" },
    // On the site's sheet and in the search.
    lakeKind: { lake: "See", river: "Fluss", pond: "Weiher" },
    noDepthMap: "Keine Tiefenkarte",
    siteCount: (count: number) => `${count} ${count === 1 ? "Tauchplatz" : "Tauchplätze"}`,
    lakeNotListed: "Mein Gewässer ist nicht in der Liste",
    lakeToChoose: "Bitte wählen",
    lakeReading: "Wird geladen…",
    lakeSuggested: "Anhand der Karte vorgeschlagen, bitte prüfen.",
    lakeMissing: "Wählen Sie ein Gewässer oder die letzte Zeile der Liste, falls es fehlt.",
    // The entry point came onto another mapped lake than the chosen one, which stays.
    lakeElsewhere: (name: string) =>
      `Laut Karte liegt der Einstieg jetzt hier: ${name}. Prüfen Sie das gewählte Gewässer.`,
    lakesUnread:
      "Die Liste der Gewässer konnte nicht gelesen werden. Sie können den Tauchplatz trotzdem speichern.",
    unknownLake: "Dieses Gewässer gibt es nicht mehr. Wählen Sie ein anderes.",
    description: "Beschreibung",
    // The two parts of the sheet that hold the practical facts.
    gettingThere: "So kommen Sie hin",
    divingHere: "Hier tauchen",
    facts: {
      wayIn: "Einstieg ins Wasser",
      fromShore: "Vom Ufer",
      byBoat: "Vom Boot",
      level: "Schwierigkeit",
      // The site in good conditions. The definition always shows with the choice: a level too low is a safety risk.
      levels: {
        beginner: {
          name: "Anfänger",
          definition:
            "Man muss nicht tiefer als 20\u00a0m tauchen. Einfacher Einstieg, keine Strömung.",
        },
        intermediate: {
          name: "Fortgeschritten",
          definition: "Bis 30\u00a0m, oder steiler Hang, oder schwierige Orientierung.",
        },
        advanced: {
          name: "Erfahren",
          definition:
            "Tiefer als 30\u00a0m, oder Strömung, schwieriger Zugang, oder ein Wrack, in das man hineintauchen kann.",
        },
      },
      levelUnknown: "Weiss ich nicht",
      // On the sheet, after the level: shows its definition.
      why: "Warum?",
      accessNote: "Anfahrt und Parkplatz",
      entryNote: "Wo man ins Wasser steigt",
      dangers: "Gefahren",
    },
    // The last part of the sheet, always there: the numbers to call from the site, by country.
    emergency: {
      title: "Bei einem Unfall",
      services: { "144": "Ambulanz", "1414": "Rega", "112": "Notruf" },
    },
    // The nearest useful places, from OpenStreetMap.
    places: {
      kinds: {
        defibrillator: "Defibrillator",
        parking: "Parkplatz",
        toilets: "Toiletten",
        // A bus or tram stop, or a station.
        stop: "Haltestelle",
      },
      // Written in OpenStreetMap; the days and the months come from the browser.
      hours: {
        always: "Tag und Nacht",
        unknown: "Öffnungszeiten unbekannt",
        closed: "geschlossen",
        holidays: "Feiertage",
        schoolHolidays: "Schulferien",
      },
      // Before « OpenStreetMap », a link, and the month.
      source: "Entfernungen in Luftlinie. Quelle:",
      unread:
        "Die Orte in der Nähe (Defibrillator, Parkplatz, Toiletten, Haltestelle) konnten nicht gelesen werden.",
    },
    save: "Speichern",
    cancel: "Abbrechen",
    movePrompt: "Ziehen Sie die Karte, bis der Kreis auf dem neuen Einstieg liegt.",
    confirmRemove: "Diesen Tauchplatz löschen? Er kann nicht wiederhergestellt werden.",
    taken:
      "Ein anderer Tauchplatz trägt bereits diesen Namen in diesem Gewässer oder unter den Tauchplätzen ohne Gewässer.",
    // The new entry would leave pins of the site more than 1 km away.
    stranded: (count: number) =>
      count > 1
        ? `${count} Pins wären mehr als 1\u00a0km vom neuen Einstieg entfernt.`
        : "1 Pin wäre mehr als 1\u00a0km vom neuen Einstieg entfernt.",
    inUse: "Dieser Tauchplatz hat noch aktive Pins: Er kann nicht gelöscht werden.",
    limited:
      "Zu viele Änderungen an Tauchplätzen in kurzer Zeit. Versuchen Sie es in einigen Minuten erneut.",
    failed: "Speichern nicht möglich. Versuchen Sie es später erneut.",
    refused:
      "Prüfen Sie den Namen (1 bis 80 Zeichen, ohne unsichtbare Zeichen), die Beschreibung (höchstens 2000 Zeichen) und die Texte zu Anfahrt, Einstieg und Gefahren (je höchstens 500 Zeichen).",
    signedOut:
      "Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an und versuchen Sie es dann noch einmal.",
    conflict:
      "Dieser Tauchplatz wurde inzwischen geändert. Prüfen Sie ihn, bevor Sie es erneut versuchen.",
  },
};
