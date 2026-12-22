// English texts, in the shape of fr.ts. U+00A0 (written \u00a0) only keeps a number on the line of its unit.
import { enAbout } from "./en-about";
import { enAuth } from "./en-auth";
import { enContact } from "./en-contact";
import { enLegal } from "./en-legal";
import { enPinsPage } from "./en-pins-page";
import { enPosition } from "./en-position";
import { enScreens } from "./en-screens";
import { enShell } from "./en-shell";
import { enSites } from "./en-sites";
import type { fr } from "./fr";
import type { Texts } from "./texts";

export const en: Texts<typeof fr> = {
  attribution: "Source: Federal Office of Topography swisstopo",
  readout: {
    label: "Depth reading",
    depth: "Depth",
    noDepth: "—",
    hint: "Hover over or tap the map to read the depth.",
  },
  appName: "DiverCity",
  map: {
    title: "Lake map",
    // A round marker holding the pins that would overlap on screen.
    group: (count: number) => `${count} pins, zoom in`,
  },
  // “+ Add” in the map's tools, and the choices of its menu.
  add: { button: "Add", pin: "A pin", site: "A site" },
  theme: {
    label: (current: string) => `Theme: ${current}`,
    heading: "Theme",
    choices: { auto: "Automatic", light: "Light", dark: "Dark" },
  },
  views: {
    legend: "View",
    bathymetry: "Bathymetry",
    aerial: "Aerial photo",
    national: "National map",
    layers: "Map layers",
  },
  ...enAuth,
  ...enContact,
  ...enAbout,
  ...enLegal,
  ...enPinsPage,
  ...enPosition,
  ...enScreens,
  ...enShell,
  ...enSites,
  pins: {
    title: "Pins",
    close: "Close",
    openSheet: "View details",
    move: "Move",
    depthLabel: "Depth",
    loading: "Loading pins…",
    empty: "No pins yet.",
    noMatch: "No pins match the filters.",
    loadFailed: "The pins could not be loaded.",
    retry: "Try again",
    noDepth: "Depth not given",
    add: "Add a pin",
    edit: "Edit",
    remove: "Delete",
    signInToEdit: "Sign in to add or edit pins.",
    finishEditing: "Save or cancel your current edit first.",
    modified: (day: string, author: string | null) =>
      author ? `Edited on ${day} by ${author}` : `Edited on ${day}`,
  },
  links: { missing: "This pin does not exist or has been deleted." },
  // Under a sheet's icons on a touch screen, with « measure.start »: short, as five stand side by side.
  sheetWords: { edit: "Edit", move: "Move", link: "Link", remove: "Delete" },
  share: {
    button: "Copy link",
    copied: "Link copied.",
    copyThis: "Copy this link:",
  },
  deletion: {
    confirm: "Delete this pin?",
    remove: "Delete",
    keep: "Keep",
    myDeletions: "My deletions",
    restore: "Put back online",
    restoreNamed: (name: string) => `Put ${name} back online`,
    removed: "Pin deleted. You can put it back online from “My deletions”.",
    changed: "This pin has changed in the meantime. Check it before trying again.",
    siteGone: "The site of this pin has been deleted: the pin cannot be put back online.",
    // Its site's entry moved more than 1 km away while the pin was deleted.
    tooFar:
      "The entry point of its site is now more than 1\u00a0km from this pin: the pin cannot be put back online.",
  },
  // The menu a right click or a long press opens on the map or on a pin.
  mapMenu: {
    pointLabel: "Actions for this point",
    pinLabel: (name: string) => `Actions for “${name}”`,
    measureFrom: "Measure from here",
    sharePlace: "Share this place",
    share: "Share",
    // The title handed to the system share sheet with the link of a place.
    shareTitle: "DiverCity",
  },
  measure: {
    start: "Measure",
    label: "Measurement",
    from: "Tap the starting point.",
    to: "Tap the end point.",
    again: "Tap the map to start again.",
    finish: "Clear the measurement",
    flat: (distance: string) => `${distance} horizontal`,
    bearing: (out: string, back: string) => `Magnetic bearing ${out}, return ${back}`,
    tooClose: "Points too close for a bearing.",
    alongBottom: (distance: string) => `${distance} along the bottom`,
    alongBottomReading: "Reading depths…",
    alongBottomUnknown: "Length along the bottom unknown: part of the route is outside the data.",
    depths: (from: string, to: string) => `From ${from} to ${to} deep`,
  },
  editor: {
    newTitle: "New pin",
    editTitle: "Edit the pin",
    move: "Move",
    moveCancel: "Cancel the move",
    // While the point follows the map, under the pin fixed at its centre.
    follow: "Drag the map to bring the tip to the right spot.",
    cancel: "Cancel",
    name: "Name",
    type: "Type",
    chooseType: "Choose a type",
    typeMissing: "Choose a type.",
    depth: "Depth (m)",
    depthFormat: "From 0.1 to 999.9, to one decimal place.",
    depthSource: "Depth source",
    model: "Read from the map",
    measured: "Measured while diving",
    note: "Note",
    site: "Site",
    chooseSite: "Choose a site",
    noSite: "No site within 1\u00a0km. Close the form, then “+ Add” › “A site”.",
    // The pin's site lies more than 1 km away, as after the pin moved: the database would refuse it.
    siteTooFar:
      "This site is more than 1\u00a0km from the pin: move the pin or choose a closer site.",
    // The pin's site while the list of sites does not hold it (not read yet, or created by someone since).
    currentSite: "Current site",
    save: "Save",
    refused:
      "Check the name (1 to 80 characters, no invisible characters), the note (2,000 characters at most) and that the pin is within 1\u00a0km of its site.",
    limited: "Too many changes in a short time. Try again in a few minutes.",
    signedOut: "Your session has expired. Sign in again, then save again.",
    failed: "Could not save. Try again in a moment.",
    siteGone: "This site has been deleted in the meantime. Choose another one.",
    changed: (fields: string) =>
      `Someone edited this pin while you were editing it${fields ? ` (${fields})` : ""}. Your input is kept: “Save” will replace their version, “Cancel” will show theirs.`,
    deletedMeanwhile:
      "This pin has been deleted in the meantime: your input can no longer be saved.",
    fieldNames: {
      name: "name",
      type: "type",
      position: "position",
      depth: "depth",
      note: "note",
    },
  },
  filters: {
    legend: "Types",
    type: "Type",
    all: "All",
    none: "None",
    some: (count: number) => `${count} types`,
    checkAll: "Check all",
    uncheckAll: "Uncheck all",
  },
  export: {
    csv: "Export as CSV",
    geoJson: "Export as GeoJSON",
    modelSource: "Read from the map (swissBATHY3D, swisstopo)",
    measuredSource: "Measured while diving",
    attribution: "“model” depths: Source: Federal Office of Topography swisstopo (swissBATHY3D)",
  },
  depthSources: {
    model: "estimated",
    measured: "measured while diving",
  },
  depthSourceWords: { model: "Estimated", measured: "Measured" },
  pinTypes: {
    wreck: "Wreck",
    structure: "Structure",
    statue: "Statue",
    relief: "Terrain",
    fauna_flora: "Fauna and flora",
    landmark: "Landmark",
    hazard: "Hazard",
    other: "Other",
  },
  // MapLibre's own texts, passed to the map as its locale.
  mapLibre: {
    "Map.Title": "Map",
    "NavigationControl.ZoomIn": "Zoom in",
    "NavigationControl.ZoomOut": "Zoom out",
    "NavigationControl.ResetBearing": "Drag to rotate the map, click to reset north",
    "GeolocateControl.FindMyLocation": "Find my location",
  },
  locate: {
    unavailable: "Location unavailable. Allow location for this site in your browser settings.",
    notFound: "Location not found, try again outdoors.",
    dismiss: "OK",
  },
};
