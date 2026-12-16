import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { depthEdited, draftFromPin, fieldsFromDraft } from "./draft";
import {
  INITIAL_PANEL,
  cancelEditor,
  editDraft,
  openEditor,
  placed,
  pointTyped,
  selectPin,
  startPlacing,
  type PanelState,
} from "./panel-state";

const start = { lat: 46.9, lon: 6.8 };
const typed = { lat: 46.95, lon: 6.87 };
const sites = [
  {
    id: "start",
    lakeId: "neuchatel",
    name: "Départ",
    entry: start,
    updatedAt: "",
    description: "",
    authorName: null,
  },
  {
    id: "typed",
    lakeId: "neuchatel",
    name: "Saisi",
    entry: typed,
    updatedAt: "",
    description: "",
    authorName: null,
  },
];
const pin: Pin = {
  id: "wreck",
  siteId: "start",
  name: "Épave",
  type: "wreck",
  point: start,
  depthM: 5,
  depthSource: "model",
  note: "",
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
};

const draftOf = (state: PanelState) =>
  state.view.kind === "editor" ? state.view.editor.draft : null;

describe("typing a position in the form", () => {
  const form = placed(startPlacing(INITIAL_PANEL, "new"), { point: start, depthM: 3 }, sites);

  it("gives a new pin the typed point and its nearest site at once, without the old point's model depth", () => {
    const draft = draftOf(pointTyped(form, typed, sites));
    expect(draft).toMatchObject({ point: typed, site: "typed", depthText: "" });
    // Saved before the map reads the new point's depth, the pin has none rather than a wrong one.
    if (!draft) throw new Error("No form");
    expect(fieldsFromDraft({ ...draft, type: "wreck" })).toMatchObject({
      point: typed,
      depthM: null,
      depthSource: null,
    });
  });

  it("fills the model depth again once the map reads it at the typed point", () => {
    const state = placed(pointTyped(form, typed, sites), { point: typed, depthM: 41.2 }, sites);
    expect(draftOf(state)).toMatchObject({ depthText: "41,2", depthSource: "model" });
  });

  it("keeps a depth the diver measured", () => {
    const draft = draftOf(form);
    if (!draft) throw new Error("No form");
    const measured = editDraft(form, depthEdited(draft, "12,5"));
    expect(draftOf(pointTyped(measured, typed, sites))).toMatchObject({
      depthText: "12,5",
      depthSource: "measured",
    });
  });

  it("asks the map to jump to the typed point, each time a new request", () => {
    const once = pointTyped(form, typed, sites);
    expect(once.focus).toEqual({ point: typed, key: 1, instant: true });
    expect(pointTyped(once, typed, sites).focus?.key).toBe(2);
  });

  it("moves a saved pin's point after « Déplacer », its site kept, its model depth read again", () => {
    const moving = startPlacing(openEditor(selectPin(INITIAL_PANEL, pin), pin), "move");
    const state = pointTyped(moving, typed, sites);
    expect(draftOf(state)).toEqual({ ...draftFromPin(pin), point: typed, depthText: "" });
    const read = placed(state, { point: typed, depthM: 41.2 }, sites);
    expect(draftOf(read)).toMatchObject({ depthText: "41,2", depthSource: "model" });
  });

  it("changes nothing once the point no longer follows the map", () => {
    const closed = cancelEditor(form);
    expect(pointTyped(closed, typed, sites)).toBe(closed);
  });
});
