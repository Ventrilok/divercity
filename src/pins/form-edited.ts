import { draftFromPin, type PinDraft } from "./draft";
import type { Editor } from "./panel-state";

// The map's depth follows the point, or is read on opening: only the one a diver types counts.
const TEXT_FIELDS: readonly (keyof Omit<PinDraft, "point" | "depthM">)[] = [
  "site",
  "name",
  "type",
  "typedDepth",
  "note",
];

function sameDraft(a: PinDraft, b: PinDraft): boolean {
  const samePoint = a.point.lat === b.point.lat && a.point.lon === b.point.lon;
  return samePoint && TEXT_FIELDS.every((field) => a[field] === b[field]);
}

/** Whether leaving the page now would lose something the diver did in the form. */
export function formEdited({ base, draft, siteChosen }: Editor): boolean {
  if (base) return !sameDraft(draft, draftFromPin(base));
  // A new pin's point, site and depth follow the map on their own: only what the diver typed or chose counts.
  const typed = [draft.name, draft.type, draft.typedDepth, draft.note].some(
    (value) => value !== "",
  );
  return typed || siteChosen;
}
