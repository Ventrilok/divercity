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
    close: "Close the search",
    none: "No results",
    loading: "Loading…",
  },
  phoneMenu: { button: "Menu: Contact, How it works, theme" },
  menu: {
    label: "Menu",
    map: "Map",
    me: "Me",
    information: "Information",
    collapse: "Collapse the menu",
    expand: "Expand the menu",
  },
};
