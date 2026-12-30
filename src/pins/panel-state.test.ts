import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { newDraft } from "./draft";
import {
  INITIAL_PANEL,
  addFocused,
  cancelEditor,
  deselectPin,
  editDraft,
  goToPin,
  openEditor,
  placed,
  leaveForm,
  saveFailed,
  selectPin,
  showList,
  shownPin,
  startPlacing,
  togglePanel,
} from "./panel-state";

function pinAt(id: string, lat: number): Pin {
  return {
    id,
    siteId: "boudry",
    name: id,
    type: "wreck",
    point: { lat, lon: 6.8 },
    depthM: null,
    depthTyped: false,
    note: "",
    updatedAt: "2026-12-05T06:37:41.209274+00:00",
    authorName: null,
    createdBy: null,
  };
}

const first = pinAt("first", 46.9);
const second = pinAt("second", 46.8);

describe("panel state", () => {
  it("starts on the closed list with nothing to centre on", () => {
    expect(INITIAL_PANEL).toEqual({
      view: { kind: "list" },
      open: false,
      focus: null,
      addFocus: 0,
      placing: null,
      notice: null,
    });
  });

  it("opens the pin's card, closing another's whole sheet, and leaves the map still", () => {
    expect(selectPin(INITIAL_PANEL, first)).toEqual({
      view: { kind: "sheet", pinId: "first", confirmingDelete: false },
      open: false,
      focus: null,
      addFocus: 0,
      placing: null,
      notice: null,
    });
    expect(selectPin({ ...INITIAL_PANEL, open: true }, first).open).toBe(false);
    expect(selectPin({ ...selectPin(INITIAL_PANEL, first), open: true }, second).open).toBe(false);
  });

  it("numbers each centring request so a repeated pin is requested again", () => {
    const once = goToPin(INITIAL_PANEL, first);
    expect(once.view).toEqual(selectPin(INITIAL_PANEL, first).view);
    expect(once.focus).toEqual({ point: first.point, key: 1 });
    expect(goToPin(once, second, { zoom: 18 }).focus).toEqual({
      point: second.point,
      key: 2,
      zoom: 18,
    });
    expect(goToPin(once, first).focus).toEqual({ point: first.point, key: 2 });
  });

  it("gives up the way to a pin when another is chosen on the map", () => {
    expect(selectPin(goToPin(INITIAL_PANEL, first), second).focus).toBeNull();
  });

  it("never moves the map away from a form", () => {
    const spot = { point: { lat: 46.95, lon: 6.87 }, depthM: 12.3 };
    const editing = placed(startPlacing(INITIAL_PANEL, "new"), spot, []);
    expect(goToPin(editing, first).focus).toBeNull();
    expect(goToPin(editing, first).notice).toBe("finishEditing");
  });

  it("lets the pin go", () => {
    const back = showList(selectPin(INITIAL_PANEL, first));
    expect(back.view).toEqual({ kind: "list" });
  });

  it("deselects the pin of the sheet, folded", () => {
    const noticed = { ...selectPin(INITIAL_PANEL, first), notice: "changed" as const };
    const deselected = deselectPin(noticed);
    expect(deselected.view).toEqual({ kind: "list" });
    expect(deselected.open).toBe(false);
    expect(deselected.notice).toBeNull();
  });

  it("leaves the list and the form as they are when the map is touched", () => {
    const listed = { ...INITIAL_PANEL, open: true };
    expect(deselectPin(listed)).toBe(listed);
    const spot = { point: { lat: 46.95, lon: 6.87 }, depthM: 12.3 };
    const editing = placed(startPlacing(INITIAL_PANEL, "new"), spot, []);
    expect(deselectPin(editing)).toBe(editing);
  });

  it("drops the notice of the sheet when going back to the list", () => {
    const noticed = { ...selectPin(INITIAL_PANEL, first), notice: "changed" as const };
    expect(showList(noticed).notice).toBeNull();
  });

  it("toggles the panel", () => {
    expect(togglePanel(INITIAL_PANEL).open).toBe(true);
    expect(togglePanel(togglePanel(INITIAL_PANEL)).open).toBe(false);
  });

  it("shows the pin of the sheet, or nothing", () => {
    const onSheet = selectPin(INITIAL_PANEL, second);
    expect(shownPin(onSheet, [first, second])).toBe(second);
    expect(shownPin(onSheet, [first])).toBeNull();
    expect(shownPin(INITIAL_PANEL, [first, second])).toBeNull();
  });

  describe("saving a new pin", () => {
    const place = { point: { lat: 46.95, lon: 6.87 }, depthM: 12.3 };
    const form = placed(startPlacing(INITIAL_PANEL, "new"), place, []);
    const editorOf = (state: typeof form) =>
      state.view.kind === "editor" ? state.view.editor : null;

    it("starts a form with no failure", () => {
      expect(editorOf(form)?.failure).toBeNull();
    });

    it("keeps the draft when the save fails", () => {
      const state = saveFailed(form, "refused");
      expect(editorOf(state)?.failure).toBe("refused");
      expect(editorOf(state)?.draft).toEqual(editorOf(form)?.draft);
    });

    it("clears the failure when the draft is edited", () => {
      const draft = { ...newDraft(place, []), name: "Épave" };
      const state = editDraft(saveFailed(form, "refused"), draft);
      expect(editorOf(state)?.failure).toBeNull();
      expect(editorOf(state)?.draft).toEqual(draft);
    });

    it("ignores a failure or an edit when no form is open", () => {
      expect(saveFailed(INITIAL_PANEL, "failed")).toBe(INITIAL_PANEL);
      expect(editDraft(INITIAL_PANEL, newDraft(place, []))).toBe(INITIAL_PANEL);
    });

    it("opens the card of the saved pin, the map still", () => {
      const state = leaveForm(form, first);
      expect(state.view).toEqual({ kind: "sheet", pinId: "first", confirmingDelete: false });
      expect(state.open).toBe(false);
      expect(state.focus).toBeNull();
      expect(state.notice).toBeNull();
    });
  });

  it("gives back on « Enregistrer » the whole sheet a form was opened from, else the card", () => {
    const card = selectPin(INITIAL_PANEL, first);
    expect(leaveForm(openEditor(card, first), first).open).toBe(false);
    expect(leaveForm(openEditor({ ...card, open: true }, first), first).open).toBe(true);
  });

  it("forgets the request to focus the add button once it was applied", () => {
    const spot = { point: { lat: 46.95, lon: 6.87 }, depthM: 12.3 };
    const asked = cancelEditor(placed(startPlacing(INITIAL_PANEL, "new"), spot, []));
    expect(addFocused(asked).addFocus).toBe(0);
  });
});
