import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { newDraft } from "./draft";
import {
  INITIAL_PANEL,
  addFocused,
  cancelEditor,
  cancelPlacing,
  deselectPin,
  editDraft,
  forgetLastPin,
  placed,
  saved,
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
    name: id,
    type: "wreck",
    point: { lat, lon: 6.8 },
    depthM: null,
    depthSource: null,
    note: "",
    updatedAt: "2026-12-05T06:37:41.209274+00:00",
    authorName: null,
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
      lastPinId: null,
      addFocus: 0,
      moveFocus: 0,
      placing: null,
      reopen: true,
      notice: null,
    });
  });

  it("opens the sheet folded, unless unfolded on a sheet, and asks to centre on the pin", () => {
    expect(selectPin(INITIAL_PANEL, first)).toEqual({
      view: { kind: "sheet", pinId: "first", confirmingDelete: false },
      open: false,
      focus: { point: first.point, key: 1 },
      lastPinId: "first",
      addFocus: 0,
      moveFocus: 0,
      placing: null,
      reopen: true,
      notice: null,
    });
    expect(selectPin({ ...INITIAL_PANEL, open: true }, first).open).toBe(false);
    expect(selectPin({ ...selectPin(INITIAL_PANEL, first), open: true }, second).open).toBe(true);
  });

  it("numbers each centring request so a repeated pin is requested again", () => {
    const once = selectPin(INITIAL_PANEL, first);
    expect(selectPin(once, second).focus).toEqual({ point: second.point, key: 2 });
    expect(selectPin(once, first).focus).toEqual({ point: first.point, key: 2 });
  });

  it("goes back to the list and remembers the last pin", () => {
    const back = showList(selectPin(INITIAL_PANEL, first));
    expect(back.view).toEqual({ kind: "list" });
    expect(back.lastPinId).toBe("first");
  });

  it("deselects the pin of the sheet: the list, folded, and the row remembered", () => {
    const noticed = { ...selectPin(INITIAL_PANEL, first), notice: "changed" as const };
    const deselected = deselectPin(noticed);
    expect(deselected.view).toEqual({ kind: "list" });
    expect(deselected.open).toBe(false);
    expect(deselected.notice).toBeNull();
    expect(deselected.lastPinId).toBe("first");
  });

  it("leaves the list and the form as they are when the map is touched", () => {
    const listed = { ...INITIAL_PANEL, open: true };
    expect(deselectPin(listed)).toBe(listed);
    const spot = { point: { lat: 46.95, lon: 6.87 }, depthM: 12.3 };
    const editing = placed(startPlacing(INITIAL_PANEL, "new"), spot);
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

  describe("placing a new pin", () => {
    const place = { point: { lat: 46.95, lon: 6.87 }, depthM: 12.3 };
    const opened = { ...INITIAL_PANEL, open: true, notice: "finishEditing" as const };

    it("folds the panel and clears the notice when placing starts", () => {
      const state = startPlacing(opened, "new");
      expect(state.placing).toBe("new");
      expect(state.open).toBe(false);
      expect(state.notice).toBeNull();
    });

    it("reopens the panel on the same view when placing is cancelled", () => {
      const onSheet = selectPin(INITIAL_PANEL, first);
      const state = cancelPlacing(startPlacing(onSheet, "new"));
      expect(state.placing).toBeNull();
      expect(state.open).toBe(true);
      expect(state.view).toEqual(onSheet.view);
    });

    it("asks for the focus to return to the add button when placing is cancelled", () => {
      const state = cancelPlacing(startPlacing(INITIAL_PANEL, "new"));
      expect(state.addFocus).toBe(INITIAL_PANEL.addFocus + 1);
    });

    it("ends the placement when a pin is chosen meanwhile", () => {
      const state = selectPin(startPlacing(INITIAL_PANEL, "new"), first);
      expect(state.placing).toBeNull();
      expect(state.view).toEqual({ kind: "sheet", pinId: "first", confirmingDelete: false });
    });

    it("opens the form with a draft at the placed point", () => {
      const state = placed(startPlacing(INITIAL_PANEL, "new"), place);
      expect(state.view).toEqual({
        kind: "editor",
        editor: { pinId: null, base: null, draft: newDraft(place), failure: null, conflict: null },
      });
      expect(state.placing).toBeNull();
      expect(state.open).toBe(true);
    });

    it("goes back to the list when the form of a new pin is cancelled", () => {
      const form = placed(startPlacing(INITIAL_PANEL, "new"), place);
      expect(cancelEditor(form).view).toEqual({ kind: "list" });
    });

    it("asks for the focus to return to the add button when the form is cancelled", () => {
      const form = placed(startPlacing(INITIAL_PANEL, "new"), place);
      expect(cancelEditor(form).addFocus).toBe(form.addFocus + 1);
    });

    it("keeps the form and asks to finish it when another pin is chosen", () => {
      const form = placed(startPlacing(INITIAL_PANEL, "new"), place);
      const state = selectPin(form, first);
      expect(state.view).toEqual(form.view);
      expect(state.notice).toBe("finishEditing");
      expect(state.focus).toBe(form.focus);
    });

    it("clears the notice once the form is left", () => {
      const form = placed(startPlacing(INITIAL_PANEL, "new"), place);
      expect(cancelEditor(selectPin(form, first)).notice).toBeNull();
    });
  });

  describe("saving a new pin", () => {
    const place = { point: { lat: 46.95, lon: 6.87 }, depthM: 12.3 };
    const form = placed(startPlacing(INITIAL_PANEL, "new"), place);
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
      const draft = { ...newDraft(place), name: "Épave" };
      const state = editDraft(saveFailed(form, "refused"), draft);
      expect(editorOf(state)?.failure).toBeNull();
      expect(editorOf(state)?.draft).toBe(draft);
    });

    it("ignores a failure or an edit when no form is open", () => {
      expect(saveFailed(INITIAL_PANEL, "failed")).toBe(INITIAL_PANEL);
      expect(editDraft(INITIAL_PANEL, newDraft(place))).toBe(INITIAL_PANEL);
    });

    it("opens the sheet of the saved pin, centred on it", () => {
      const state = saved(form, first);
      expect(state.view).toEqual({ kind: "sheet", pinId: "first", confirmingDelete: false });
      expect(state.open).toBe(true);
      expect(state.focus).toEqual({ point: first.point, key: 1 });
      expect(state.lastPinId).toBe("first");
      expect(state.notice).toBeNull();
    });
  });

  it("forgets the request to focus the add button once it was applied", () => {
    const asked = cancelPlacing(startPlacing(INITIAL_PANEL, "new"));
    expect(addFocused(asked).addFocus).toBe(0);
  });

  it("forgets the last pin once the list has focused it", () => {
    const back = showList(selectPin(INITIAL_PANEL, first));
    expect(forgetLastPin(back).lastPinId).toBeNull();
    expect(forgetLastPin(back).view).toEqual({ kind: "list" });
  });
});
