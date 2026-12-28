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
    // On the cards and on the whole sheet.
    deepestPin: "Deepest pin",
    // On the short card, right after the depth.
    // The way to the entry point, outside DiverCity: the name says where it leads.
    directions: "Directions (Google Maps)",
    directionsWord: "Directions",
    noDepth: "No depth",
    // As a pin's line.
    modified: (day: string) => `Edited on ${day}`,
    name: "Site name",
    lake: "Water body",
    lakeKinds: { lake: "Lakes", river: "Rivers", pond: "Ponds" },
    // On the site's sheet and in the search.
    lakeKind: { lake: "Lake", river: "River", pond: "Pond" },
    noDepthMap: "No depth map",
    siteCount: (count: number) => `${count} site${count === 1 ? "" : "s"}`,
    lakeNotListed: "My water body is not in the list",
    lakeToChoose: "To choose",
    lakeReading: "Loading…",
    lakeSuggested: "Suggested from the map, please check.",
    lakeMissing: "Choose a water body, or the last line of the list if it is not there.",
    // The entry point came onto another mapped lake than the chosen one, which stays.
    lakeElsewhere: (name: string) =>
      `According to the map, the entry point is now here: ${name}. Check the chosen water body.`,
    lakesUnread: "The list of water bodies could not be read. You can still save the site.",
    unknownLake: "This water body no longer exists. Choose another one.",
    description: "Description",
    // The two parts of the sheet that hold the practical facts.
    gettingThere: "Getting there",
    divingHere: "Diving here",
    facts: {
      wayIn: "Getting into the water",
      fromShore: "From the shore",
      byBoat: "By boat",
      level: "Difficulty",
      // The site in good conditions. The definition always shows with the choice: a level too low is a safety risk.
      levels: {
        beginner: {
          name: "Beginner",
          definition: "No need to go below 20\u00a0m. Easy entry, no current.",
        },
        intermediate: {
          name: "Intermediate",
          definition: "Down to 30\u00a0m, or a steep slope, or hard to find one's way.",
        },
        advanced: {
          name: "Advanced",
          definition:
            "Below 30\u00a0m, or current, a difficult access, or a wreck that can be entered.",
        },
      },
      levelUnknown: "I don't know",
      // On the sheet, after the level: shows its definition.
      why: "Why?",
      accessNote: "Access and parking",
      entryNote: "Where to get into the water",
      dangers: "Dangers",
    },
    // The last part of the sheet, always there: the numbers to call from the site, by country.
    emergency: {
      title: "In case of an accident",
      services: { "144": "Ambulance", "1414": "Rega", "112": "Emergency" },
    },
    // The nearest useful places, from OpenStreetMap.
    places: {
      kinds: {
        defibrillator: "Defibrillator",
        parking: "Car park",
        toilets: "Toilets",
        // A bus or tram stop, or a station.
        stop: "Public transport",
      },
      // Written in OpenStreetMap; the days and the months come from the browser.
      hours: {
        always: "Day and night",
        unknown: "Opening hours unknown",
        closed: "closed",
        holidays: "public holidays",
        schoolHolidays: "school holidays",
      },
      // Before « OpenStreetMap », a link, and the month.
      source: "Distances as the crow flies. Source:",
      unread:
        "The places nearby (defibrillator, car park, toilets, public transport) could not be read.",
    },
    save: "Save",
    cancel: "Cancel",
    movePrompt: "Drag the map to bring the ring onto the new entry point.",
    confirmRemove: "Delete this site? It cannot be put back online.",
    taken: "Another site already has this name on this water body, or among the sites without one.",
    // The new entry would leave pins of the site more than 1 km away.
    stranded: (count: number) =>
      count > 1
        ? `${count} pins would be more than 1\u00a0km from the new entry point.`
        : "1 pin would be more than 1\u00a0km from the new entry point.",
    inUse: "This site still has pins online: it cannot be deleted.",
    limited: "Too many site changes in a short time. Try again in a few minutes.",
    failed: "Could not save. Try again in a moment.",
    refused:
      "Check the name (1 to 80 characters, no invisible characters), the description (2,000 characters at most) and the texts on access, the way into the water and dangers (500 characters at most each).",
    signedOut: "Your session has expired. Sign in again, then try again.",
    conflict: "This site has changed in the meantime. Check it before trying again.",
  },
};
