import type { Pin, PinFields, PinType } from "../data/pin-row";
import type { Site } from "../data/site-row";
import type { Wgs84 } from "../lib/coords";
import type { DepthRead } from "../lib/depth-read";
import { sitesInReach } from "../lib/nearest-sites";

/** A point chosen on the map, with the depth the model gives there: `undefined` while it is being read. */
export type Place = { point: Wgs84; depthM: DepthRead | undefined };

export type PinDraft = {
  /** The id of the pin's site, chosen among those within 1 km; null while there is none to choose. */
  site: string | null;
  name: string;
  type: PinType | "";
  point: Wgs84;
  /** The map's depth at the point; `undefined` while it is being read. */
  depthM: DepthRead | undefined;
  note: string;
};

/** As the database keeps it; it refuses a depth of 0. */
export function depthToTenth(depthM: Place["depthM"]): PinDraft["depthM"] {
  return typeof depthM === "number" ? Math.round(depthM * 10) / 10 || null : depthM;
}

// The nearest site within 1 km, or none: a new site is made on the map, not from the pin.
const nearestSite = (sites: readonly Site[], point: Wgs84) =>
  sitesInReach(sites, point)[0]?.id ?? null;

export function newDraft(place: Place, sites: readonly Site[]): PinDraft {
  return {
    site: nearestSite(sites, place.point),
    name: "",
    type: "",
    point: place.point,
    depthM: depthToTenth(place.depthM),
    note: "",
  };
}

// A pin saved without a depth gets the map's: it is read as at a new point.
const depthOf = (pin: Pin) => pin.depthM ?? undefined;

/** The form of an existing pin starts from the pin as it is. */
export function draftFromPin(pin: Pin): PinDraft {
  return {
    site: pin.siteId,
    name: pin.name,
    type: pin.type,
    point: pin.point,
    depthM: depthOf(pin),
    note: pin.note,
  };
}

/** A depth belongs to a point: at a new one, the old depth goes at once, before the new one is read. */
export function movedDraft(draft: PinDraft, place: Place): PinDraft {
  return { ...draft, point: place.point, depthM: depthToTenth(place.depthM) };
}

/** « Annuler le déplacement »: the pin's own point and depth come back. */
export function restoredDraft(draft: PinDraft, pin: Pin): PinDraft {
  return { ...draft, point: pin.point, depthM: depthOf(pin) };
}

/** A new pin follows the map with its nearest site, unless the diver chose the site (`sites` is then `null`). */
export function followedDraft(
  draft: PinDraft,
  place: Place,
  sites: readonly Site[] | null,
): PinDraft {
  const site = sites ? nearestSite(sites, place.point) : draft.site;
  return { ...movedDraft(draft, place), site };
}

/** The fields to write, or null while the draft has no type or no site, or its depth is being read. */
export function fieldsFromDraft(draft: PinDraft): PinFields | null {
  if (draft.type === "" || draft.site === null || draft.depthM === undefined) return null;
  return {
    siteId: draft.site,
    name: draft.name.trim(),
    type: draft.type,
    point: draft.point,
    depthM: draft.depthM === "failed" ? null : draft.depthM,
    note: draft.note,
  };
}
