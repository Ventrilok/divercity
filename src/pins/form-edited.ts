import { draftFromPin, type PinDraft } from "./draft";
import type { Editor } from "./panel-state";

const TEXT_FIELDS: readonly (keyof Omit<PinDraft, "point">)[] = [
  "site",
  "name",
  "type",
  "depthText",
  "depthSource",
  "note",
];

function sameDraft(a: PinDraft, b: PinDraft): boolean {
  const samePoint = a.point.lat === b.point.lat && a.point.lon === b.point.lon;
  return samePoint && TEXT_FIELDS.every((field) => a[field] === b[field]);
}

/** Whether leaving the page now would lose something the diver did in the form. */
export function formEdited({ base, draft, siteChosen }: Editor): boolean {
  if (base) return !sameDraft(draft, draftFromPin(base));
  // A new pin's point, site and model depth follow the map on their own: only what the diver typed or chose counts.
  const typed = draft.name !== "" || draft.type !== "" || draft.note !== "";
  return typed || draft.depthSource === "measured" || siteChosen;
}
