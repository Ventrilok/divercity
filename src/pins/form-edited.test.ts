import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import type { Site } from "../data/site-row";
import { draftFromPin, newDraft } from "./draft";
import { formEdited } from "./form-edited";
import {
  INITIAL_PANEL,
  editDraft,
  openEditor,
  placed,
  startPlacing,
  type Editor,
  type PanelState,
} from "./panel-state";
import { depthRead } from "./save-state";

const pin: Pin = {
  id: "wreck",
  siteId: "boudry",
  name: "Épave",
  type: "wreck",
  point: { lat: 46.9, lon: 6.8 },
  depthM: 12.5,
  depthTyped: false,
  note: "Bouée",
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
  createdBy: null,
};
const sites: Site[] = [];

function editorOf(state: PanelState): Editor {
  if (state.view.kind !== "editor") throw new Error("No form open");
  return state.view.editor;
}

describe("an existing pin's form", () => {
  const form = openEditor(INITIAL_PANEL, pin);
  const draft = draftFromPin(pin);

  it("is untouched as it opens", () => {
    expect(formEdited(editorOf(form))).toBe(false);
  });

  it("is untouched once the map gives a depth to a pin that had none", () => {
    const opened = openEditor(INITIAL_PANEL, { ...pin, depthM: null });
    const { point } = editorOf(opened).draft;
    expect(formEdited(editorOf(depthRead(opened, point, 101)))).toBe(false);
  });

  it("is edited once its name changes", () => {
    expect(formEdited(editorOf(editDraft(form, { ...draft, name: "Épave revue" })))).toBe(true);
  });

  it("is edited once its note changes", () => {
    expect(formEdited(editorOf(editDraft(form, { ...draft, note: "Longue note" })))).toBe(true);
  });

  it("is edited once its typed depth changes, not when it is read again", () => {
    const opened = openEditor(INITIAL_PANEL, { ...pin, depthTyped: true });
    const read = depthRead(opened, pin.point, null);
    expect(formEdited(editorOf(read))).toBe(false);
    const corrected = { ...editorOf(read).draft, typedDepth: "14" };
    expect(formEdited(editorOf(editDraft(read, corrected)))).toBe(true);
  });

  it("is edited once the pin is moved", () => {
    const moving = startPlacing(form, "move");
    const moved = placed(moving, { point: { lat: 46.91, lon: 6.8 }, depthM: undefined }, sites);
    expect(formEdited(editorOf(moved))).toBe(true);
  });
});

describe("a new pin's form", () => {
  const place = { point: { lat: 46.9, lon: 6.8 }, depthM: 8 };
  const form = placed(startPlacing(INITIAL_PANEL, "new"), place, sites);

  it("is untouched as it opens", () => {
    expect(formEdited(editorOf(form))).toBe(false);
  });

  it("stays untouched while its point follows the map", () => {
    const followed = placed(form, { point: { lat: 46.91, lon: 6.8 }, depthM: 9 }, sites);
    expect(formEdited(editorOf(followed))).toBe(false);
  });

  it("is edited once it has a typed depth", () => {
    const typed = editDraft(form, { ...newDraft(place, sites), typedDepth: "8" });
    expect(formEdited(editorOf(typed))).toBe(true);
  });

  it("is edited once it has a name", () => {
    const named = editDraft(form, { ...newDraft(place, sites), name: "Tombant" });
    expect(formEdited(editorOf(named))).toBe(true);
  });
});
