import type { frPinsPage } from "./fr-pins-page";

const counted = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

export const dePinsPage: typeof frPinsPage = {
  pinsPage: {
    summary: (site: string, count: number) => `${site} · ${counted(count, "Pin", "Pins")}`,
    lake: "See:",
    site: "Tauchplatz:",
    allLakes: "Alle Seen",
    // The sites whose entry lies outside every lake, such as on a river.
    noLake: "Ausserhalb der Seen",
    allSites: "Alle Tauchplätze",
    depth: "Tiefe:",
    upTo: (depthM: number) => `bis ${depthM}\u00a0m`,
    anyDepth: "alle",
    seen: "Gesehen:",
    seenChoices: {
      all: "Alle",
      seen: "Schon gesehen",
      never: "Nicht mehr gesehen",
      mine: "Von mir noch nicht gesehen",
    },
    sort: "Sortieren:",
    reverse: "Reihenfolge umkehren",
    orders: { updated: "Zuletzt geändert", name: "Name", depth: "Tiefe", seen: "Zuletzt gesehen" },
    columns: {
      name: "Name",
      depth: "Tiefe",
      seen: "Gesehen",
      updated: "Geändert",
      actions: "Aktionen",
    },
    seeOnMap: "Auf der Karte zeigen",
    seeOnMapNamed: (name: string) => `Auf der Karte zeigen: ${name}`,
    by: (name: string) => `von ${name}`,
  },
};
