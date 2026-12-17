import type { frShell } from "./fr-shell";

export const deShell: typeof frShell = {
  language: {
    button: "DE",
    label: "Sprache: DE",
    heading: "Sprache",
    close: "Sprachliste schliessen",
    // Each language's name in German, under its own name.
    names: { fr: "Französisch", de: "Deutsch", en: "Englisch" },
  },
  phoneMenu: { button: "Menü: Kontakt, Über DiverCity, Design" },
  menu: {
    label: "Menü",
    map: "Karte",
    me: "Ich",
    howToContribute: "Mitmachen",
    collapse: "Menü einklappen",
    expand: "Menü ausklappen",
  },
};
