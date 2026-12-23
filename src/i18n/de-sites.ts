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
    // The link from a site to its pins, at least one.
    seePins: (count: number) => (count > 1 ? `${count} Pins ansehen` : "Pin ansehen"),
    maxDepthLabel: "Max. Tiefe",
    // On the short card, right after the depth.
    // The way to the entry point, outside DiverCity: the name says where it leads.
    directions: "Route (Google Maps)",
    directionsWord: "Route",
    noDepth: "Keine Tiefe",
    // As a pin's line; German needs no gender agreement here.
    modified: (day: string, author: string | null) =>
      author ? `Geändert am ${day} von ${author}` : `Geändert am ${day}`,
    name: "Name des Tauchplatzes",
    description: "Beschreibung",
    save: "Speichern",
    cancel: "Abbrechen",
    movePrompt: "Ziehen Sie die Karte, bis der Kreis auf dem neuen Einstieg liegt.",
    confirmRemove: "Diesen Tauchplatz löschen? Er kann nicht wiederhergestellt werden.",
    taken:
      "Ein anderer Tauchplatz in diesem See oder ausserhalb der Seen trägt bereits diesen Namen.",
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
      "Prüfen Sie den Namen (1 bis 80 Zeichen, ohne unsichtbare Zeichen) und die Beschreibung (höchstens 2000 Zeichen).",
    signedOut:
      "Ihre Sitzung ist abgelaufen. Melden Sie sich erneut an und versuchen Sie es dann noch einmal.",
    conflict:
      "Dieser Tauchplatz wurde inzwischen geändert. Prüfen Sie ihn, bevor Sie es erneut versuchen.",
  },
};
