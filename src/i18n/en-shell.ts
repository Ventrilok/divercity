import type { frShell } from "./fr-shell";

export const enShell: typeof frShell = {
  language: {
    label: "Language: English",
    heading: "Language",
    close: "Close the language list",
    // Each language's name in English, under its own name.
    names: { fr: "French", de: "German", en: "English" },
  },
  search: {
    label: "Search…",
    clear: "Clear the search",
    none: "No results",
    loading: "Loading…",
  },
  menu: {
    label: "Menu",
    map: "Map",
    howToContribute: "How to contribute",
    information: "Information",
    collapse: "Collapse the menu",
    expand: "Expand the menu",
  },
};
