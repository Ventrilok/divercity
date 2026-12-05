import type { DepthSource, Pin, PinFields, PinType } from "../data/pin-row";
import type { Wgs84 } from "../lib/coords";

/** A point chosen on the map, with the depth the model gives there. */
export type Place = { point: Wgs84; depthM: number | null };

export type PinDraft = {
  name: string;
  type: PinType | "";
  point: Wgs84;
  depthText: string;
  depthSource: DepthSource | null;
  note: string;
};

export function newDraft(place: Place): PinDraft {
  const tenths = place.depthM === null ? 0 : Math.round(place.depthM * 10);
  const hasDepth = tenths >= 1;
  return {
    name: "",
    type: "",
    point: place.point,
    depthText: hasDepth ? (tenths / 10).toFixed(1).replace(".", ",") : "",
    depthSource: hasDepth ? "model" : null,
    note: "",
  };
}

/** The form of an existing pin starts from the pin as it is. */
export function draftFromPin(pin: Pin): PinDraft {
  return {
    name: pin.name,
    type: pin.type,
    point: pin.point,
    depthText: pin.depthM === null ? "" : pin.depthM.toFixed(1).replace(".", ","),
    depthSource: pin.depthSource,
    note: pin.note,
  };
}

/** A model depth belongs to a point, so it is read again at the new one; a measured depth stays. */
export function movedDraft(draft: PinDraft, place: Place): PinDraft {
  const moved = { ...draft, point: place.point };
  if (draft.depthSource !== "model") return moved;
  const { depthText, depthSource } = newDraft(place);
  return { ...moved, depthText, depthSource };
}

/** Typing a depth means the diver measured it; emptying the field leaves no source. */
export function depthEdited(draft: PinDraft, text: string): PinDraft {
  return { ...draft, depthText: text, depthSource: text === "" ? null : "measured" };
}

/** The fields to write, or null while the draft has no type. */
export function fieldsFromDraft(draft: PinDraft): PinFields | null {
  if (draft.type === "") return null;
  const depth =
    draft.depthText === ""
      ? Number.NaN
      : Math.round(Number(draft.depthText.replace(",", ".")) * 10) / 10;
  const hasDepth = Number.isFinite(depth);
  return {
    name: draft.name.trim(),
    type: draft.type,
    point: draft.point,
    depthM: hasDepth ? depth : null,
    depthSource: hasDepth ? draft.depthSource : null,
    note: draft.note,
  };
}
