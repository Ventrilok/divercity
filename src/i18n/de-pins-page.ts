import type { frPinsPage } from "./fr-pins-page";

const counted = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

export const dePinsPage: typeof frPinsPage = {
  pinsPage: {
    summary: (site: string, count: number, measured: number) =>
      `${site} · ${counted(count, "Pin", "Pins")}` +
      (measured > 0 ? `, davon ${counted(measured, "Tiefe", "Tiefen")} beim Tauchen gemessen` : ""),
    lake: "See:",
    site: "Tauchplatz:",
    allLakes: "Alle Seen",
    // The sites whose entry lies outside every lake, such as on a river.
    noLake: "Ausserhalb der Seen",
    allSites: "Alle Tauchplätze",
    depth: "Tiefe:",
    upTo: (depthM: number) => `bis ${depthM}\u00a0m`,
    anyDepth: "alle",
    sort: "Sortieren:",
    reverse: "Reihenfolge umkehren",
    orders: { updated: "Zuletzt geändert", name: "Name", depth: "Tiefe" },
    columns: { name: "Name", depth: "Tiefe", updated: "Geändert", actions: "Aktionen" },
    seeOnMap: "Auf der Karte zeigen",
    seeOnMapNamed: (name: string) => `Auf der Karte zeigen: ${name}`,
    source: { measured: "gemessen", model: "geschätzt" },
    by: (name: string) => `von ${name}`,
  },
};
