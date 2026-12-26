import type { frPinsPage } from "./fr-pins-page";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

export const enPinsPage: typeof frPinsPage = {
  pinsPage: {
    summary: (site: string, count: number) => `${site} · ${plural(count, "pin")}`,
    lake: "Lake:",
    site: "Site:",
    allLakes: "All lakes",
    // The sites whose entry lies outside every lake, such as on a river.
    noLake: "Not on a lake",
    allSites: "All sites",
    depth: "Depth:",
    upTo: (depthM: number) => `up to ${depthM}\u00a0m`,
    anyDepth: "any",
    seen: "Seen:",
    seenChoices: {
      all: "All",
      seen: "Already seen",
      never: "Not seen",
      mine: "Not yet seen by me",
    },
    sort: "Sort:",
    reverse: "Reverse the order",
    orders: { updated: "Last updated", name: "Name", depth: "Depth", seen: "Last seen" },
    columns: { name: "Name", depth: "Depth", seen: "Seen", updated: "Updated", actions: "Actions" },
    seeOnMap: "See on the map",
    seeOnMapNamed: (name: string) => `See on the map: ${name}`,
    by: (name: string) => `by ${name}`,
  },
};
