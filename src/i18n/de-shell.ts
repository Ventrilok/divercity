import type { frShell } from "./fr-shell";

export const deShell: typeof frShell = {
  language: {
    label: "Sprache: Deutsch",
    heading: "Sprache",
    close: "Sprachliste schliessen",
    // Each language's name in German, under its own name.
    names: { fr: "Französisch", de: "Deutsch", en: "Englisch" },
  },
  search: {
    label: "Suchen…",
    clear: "Suche löschen",
    close: "Suche schliessen",
    none: "Keine Ergebnisse",
    loading: "Wird geladen…",
  },
  phoneMenu: { button: "Menü: Kontakt, Über DiverCity, Design" },
  menu: {
    label: "Menü",
    map: "Karte",
    me: "Ich",
    howToContribute: "Mitmachen",
    information: "Informationen",
    collapse: "Menü einklappen",
    expand: "Menü ausklappen",
  },
};
