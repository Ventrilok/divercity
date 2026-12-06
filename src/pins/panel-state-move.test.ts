import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { draftFromPin, movedDraft } from "./draft";
import {
  INITIAL_PANEL,
  cancelEditor,
  cancelPlacing,
  editDraft,
  moveFocused,
  moveFromSheet,
  openEditor,
  placed,
  saveFailed,
  saveStarted,
  selectPin,
  startPlacing,
  type PanelState,
} from "./panel-state";

const pin: Pin = {
  id: "wreck",
  name: "Épave",
  type: "wreck",
  point: { lat: 46.9, lon: 6.8 },
  depthM: 5,
  depthSource: "model",
  note: "Bouée",
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
};
const place = { point: { lat: 46.95, lon: 6.87 }, depthM: 30.04 };

function editorOf(state: PanelState) {
  return state.view.kind === "editor" ? state.view.editor : null;
}

describe("moving a pin", () => {
  const typed = { ...draftFromPin(pin), name: "Épave typed" };
  const form = editDraft(openEditor(selectPin(INITIAL_PANEL, pin), pin), typed);
  const moving = startPlacing(form, "move");

  it("folds the panel and keeps the form with what was typed", () => {
    expect(moving.placing).toBe("move");
    expect(moving.open).toBe(false);
    expect(moving.view).toEqual(form.view);
  });

  it("centres the map on the draft when a move starts", () => {
    expect(moving.focus?.point).toEqual(typed.point);
    expect(moving.focus?.key).toBeGreaterThan(form.focus?.key ?? 0);
  });

  it("leaves the map still when a new pin starts", () => {
    expect(startPlacing(form, "new").focus).toBe(form.focus);
  });

  it("puts the form back at the new point, keeping the typed fields and the base", () => {
    const state = placed(moving, place);
    expect(editorOf(state)?.draft).toEqual(movedDraft(typed, place));
    expect(editorOf(state)?.draft.name).toBe("Épave typed");
    expect(editorOf(state)?.base).toBe(pin);
    expect(state.placing).toBeNull();
    expect(state.open).toBe(true);
  });

  it("asks for the focus on the move button, not on the add button, once placed", () => {
    const state = placed(moving, place);
    expect(state.moveFocus).toBe(form.moveFocus + 1);
    expect(state.addFocus).toBe(form.addFocus);
  });

  it("gives the form back unchanged, with the focus on the move button, when cancelled", () => {
    const state = cancelPlacing(moving);
    expect(state.view).toEqual(form.view);
    expect(state.open).toBe(true);
    expect(state.placing).toBeNull();
    expect(state.moveFocus).toBe(form.moveFocus + 1);
    expect(state.addFocus).toBe(form.addFocus);
  });

  it("forgets the request once the move button has the focus", () => {
    expect(moveFocused(placed(moving, place)).moveFocus).toBe(0);
  });
});

describe("a form cancelled during a move", () => {
  it("ends the placement of a new pin", () => {
    const form = placed(INITIAL_PANEL, place);
    expect(cancelEditor(startPlacing(form, "move")).placing).toBeNull();
  });
});

describe("a failure shown before a move or a save", () => {
  const failed = saveFailed(openEditor(selectPin(INITIAL_PANEL, pin), pin), "failed");

  it("is gone once the pin is placed again", () => {
    expect(editorOf(placed(startPlacing(failed, "move"), place))?.failure).toBeNull();
  });

  it("is gone when a new save starts, so a repeated failure shows up afresh", () => {
    expect(editorOf(saveStarted(failed))?.failure).toBeNull();
  });
});

describe("a move started from the sheet", () => {
  const sheet = selectPin(INITIAL_PANEL, pin);
  const moving = moveFromSheet(sheet, pin);

  it("opens the form of that pin and starts the placement, with the panel folded", () => {
    expect(moving.view.kind).toBe("editor");
    expect(editorOf(moving)?.pinId).toBe(pin.id);
    expect(moving.placing).toBe("move");
    expect(moving.open).toBe(false);
  });

  it("centres the map on the pin", () => {
    expect(moving.focus?.point).toEqual(pin.point);
  });

  it("returns to the form, not the sheet, when cancelled", () => {
    const state = cancelPlacing(moving);
    expect(state.view.kind).toBe("editor");
    expect(state.placing).toBeNull();
    expect(state.open).toBe(true);
  });
});
