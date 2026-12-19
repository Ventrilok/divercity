import type { DepthSource, Pin, PinFields, PinType } from "../data/pin-row";
import type { Site } from "../data/site-row";
import type { Wgs84 } from "../lib/coords";
import { sitesInReach } from "../lib/nearest-sites";

/** A point chosen on the map, with the depth the model gives there: `undefined` while it is being read. */
export type Place = { point: Wgs84; depthM: number | null | undefined };

export type PinDraft = {
  /** The id of the pin's site, chosen among those within 1 km; null while there is none to choose. */
  site: string | null;
  name: string;
  type: PinType | "";
  point: Wgs84;
  depthText: string;
  depthSource: DepthSource | null;
  note: string;
};

/** The depth the model gives at a place, as the form writes it. */
function modelDepth(place: Place): Pick<PinDraft, "depthText" | "depthSource"> {
  const tenths = place.depthM == null ? 0 : Math.round(place.depthM * 10);
  const hasDepth = tenths >= 1;
  return {
    depthText: hasDepth ? (tenths / 10).toFixed(1).replace(".", ",") : "",
    depthSource: hasDepth ? "model" : null,
  };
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
    ...modelDepth(place),
    note: "",
  };
}

/** The form of an existing pin starts from the pin as it is. */
export function draftFromPin(pin: Pin): PinDraft {
  return {
    site: pin.siteId,
    name: pin.name,
    type: pin.type,
    point: pin.point,
    depthText: pin.depthM === null ? "" : pin.depthM.toFixed(1).replace(".", ","),
    depthSource: pin.depthSource,
    note: pin.note,
  };
}

/**
 * A model depth belongs to a point, so it is read again at the new one; a measured depth stays. Where the model has
 * none, such as on land, the source is kept: the map may only be passing there, and the next point is read again.
 */
export function movedDraft(draft: PinDraft, place: Place): PinDraft {
  const moved = { ...draft, point: place.point };
  if (draft.depthSource !== "model" || place.depthM === undefined) return moved;
  return { ...moved, depthText: modelDepth(place).depthText };
}

/** « Annuler le déplacement »: the pin's own point and depth come back; a depth the diver typed stays. */
export function restoredDraft(draft: PinDraft, pin: Pin): PinDraft {
  const stored = draftFromPin(pin);
  if (draft.depthSource === "measured") return { ...draft, point: stored.point };
  const { point, depthText, depthSource } = stored;
  return { ...draft, point, depthText, depthSource };
}

/**
 * A new pin's point follows the map: the model's depth and the nearest site follow it, unless the diver typed a
 * depth or chose the site (`sites` is then `null`).
 */
export function followedDraft(
  draft: PinDraft,
  place: Place,
  sites: readonly Site[] | null,
): PinDraft {
  const site = sites ? nearestSite(sites, place.point) : draft.site;
  const moved = { ...draft, point: place.point, site };
  if (draft.depthSource === "measured" || place.depthM === undefined) return moved;
  return { ...moved, ...modelDepth(place) };
}

/**
 * A typed position moves the point at once, before the model's depth there is read: a model depth is emptied
 * meanwhile, its source kept so the read fills it again, and a save in between keeps no depth rather than the old
 * point's. A measured depth stays.
 */
export function depthAwaited(draft: PinDraft): PinDraft {
  return draft.depthSource === "model" ? { ...draft, depthText: "" } : draft;
}

/** Typing a depth means the diver measured it; emptying the field leaves no source. */
export function depthEdited(draft: PinDraft, text: string): PinDraft {
  return { ...draft, depthText: text, depthSource: text === "" ? null : "measured" };
}

/** The fields to write, or null while the draft has no type or no site. */
export function fieldsFromDraft(draft: PinDraft): PinFields | null {
  if (draft.type === "" || draft.site === null) return null;
  const depth =
    draft.depthText === ""
      ? Number.NaN
      : Math.round(Number(draft.depthText.replace(",", ".")) * 10) / 10;
  const hasDepth = Number.isFinite(depth);
  return {
    siteId: draft.site,
    name: draft.name.trim(),
    type: draft.type,
    point: draft.point,
    depthM: hasDepth ? depth : null,
    depthSource: hasDepth ? draft.depthSource : null,
    note: draft.note,
  };
}
