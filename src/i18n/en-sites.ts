import type { frSites } from "./fr-sites";

export const enSites: typeof frSites = {
  sites: {
    kind: "Dive site",
    // The panel's name for a screen reader while it holds a site, as "Pins" while it holds a pin.
    panelLabel: "Dive sites",
    // The ring at the centre of the map marks the entry point: the map, slid by a finger, the mouse or the arrow
    // keys, brings the entry under it.
    addPrompt: "Drag the map to bring the ring onto the entry point.",
    newTitle: "New site",
    editTitle: "Edit site",
    pinCount: (count: number) =>
      count === 0 ? "No pins" : `${count} pin${count === 1 ? "" : "s"}`,
    // Sites close together on a map zoomed out share one label; a press zooms in.
    group: (sites: number) => `${sites} sites`,
    groupLabel: (sites: number, pins: number) =>
      `${sites} sites, ${pins === 0 ? "" : `${pins} pin${pins === 1 ? "" : "s"}, `}zoom in`,
    // The link from a site to its pins, at least one.
    seePins: (count: number) => (count > 1 ? `See the ${count} pins` : "See the pin"),
    maxDepthLabel: "Max depth",
    // On the short card, right after the depth.
    // The way to the entry point, outside DiverCity: the name says where it leads.
    directions: "Directions (Google Maps)",
    directionsWord: "Directions",
    noDepth: "No depth",
    // As a pin's line.
    modified: (day: string, author: string | null) =>
      author ? `Edited on ${day} by ${author}` : `Edited on ${day}`,
    name: "Site name",
    description: "Description",
    save: "Save",
    cancel: "Cancel",
    movePrompt: "Drag the map to bring the ring onto the new entry point.",
    confirmRemove: "Delete this site? It cannot be put back online.",
    taken: "Another site on this lake, or outside any lake, already has this name.",
    // The new entry would leave pins of the site more than 1 km away.
    stranded: (count: number) =>
      count > 1
        ? `${count} pins would be more than 1\u00a0km from the new entry point.`
        : "1 pin would be more than 1\u00a0km from the new entry point.",
    inUse: "This site still has pins online: it cannot be deleted.",
    limited: "Too many site changes in a short time. Try again in a few minutes.",
    failed: "Could not save. Try again in a moment.",
    refused:
      "Check the name (1 to 80 characters, no invisible characters) and the description (2,000 characters at most).",
    signedOut: "Your session has expired. Sign in again, then try again.",
    conflict: "This site has changed in the meantime. Check it before trying again.",
  },
};
