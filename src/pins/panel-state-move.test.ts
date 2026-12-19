import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { draftFromPin, fieldsFromDraft, movedDraft, restoredDraft } from "./draft";
import {
  INITIAL_PANEL,
  cancelEditor,
  cancelMove,
  editDraft,
  focused,
  goToPin,
  moveFromSheet,
  openEditor,
  placed,
  saveFailed,
  saveStarted,
  selectPin,
  showList,
  startPlacing,
  type PanelState,
} from "./panel-state";

const pin: Pin = {
  id: "wreck",
  siteId: "boudry",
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

  it("keeps the form open with what was typed", () => {
    expect(moving.placing).toBe("move");
    expect(moving.open).toBe(true);
    expect(moving.view).toEqual(form.view);
  });

  it("centres the map on the draft when a move starts", () => {
    expect(moving.focus?.point).toEqual(typed.point);
    expect(moving.focus?.key).toBeGreaterThan(form.focus?.key ?? 0);
  });

  it("leaves the map still when a new pin starts", () => {
    expect(startPlacing(form, "new").focus).toBe(form.focus);
  });

  it("moves the point with the map, keeping the typed fields, the site and the base", () => {
    const state = placed(moving, place, []);
    expect(editorOf(state)?.draft).toEqual(movedDraft(typed, place));
    expect(editorOf(state)?.draft.name).toBe("Épave typed");
    expect(editorOf(state)?.draft.site).toBe("boudry");
    expect(editorOf(state)?.base).toBe(pin);
    expect(state.placing).toBe("move");
  });

  it("reads the model's depth again after passing over land, and saves none there", () => {
    const onLand = placed(moving, { ...place, depthM: null }, []);
    const draft = editorOf(onLand)?.draft;
    expect(draft?.depthText).toBe("");
    expect(draft && fieldsFromDraft(draft)).toMatchObject({ depthM: null, depthSource: null });
    expect(editorOf(placed(onLand, place, []))?.draft).toMatchObject({
      depthText: "30,0",
      depthSource: "model",
    });
  });

  it("leaves the point alone when the map moves before « Déplacer »", () => {
    expect(placed(form, place, [])).toBe(form);
  });
});

describe("« Annuler le déplacement »", () => {
  const typed = { ...draftFromPin(pin), name: "Épave typed" };
  const moved = placed(
    startPlacing(editDraft(openEditor(INITIAL_PANEL, pin), typed), "move"),
    place,
    [],
  );
  const state = cancelMove(moved);

  it("puts the pin's point and depth back, keeping what was typed", () => {
    const draft = editorOf(moved)?.draft ?? typed;
    expect(editorOf(state)?.draft).toEqual(restoredDraft(draft, pin));
    expect(editorOf(state)?.draft.point).toEqual(pin.point);
    expect(editorOf(state)?.draft.name).toBe("Épave typed");
  });

  it("stops the point following the map and keeps the form open", () => {
    expect(state.placing).toBeNull();
    expect(state.open).toBe(true);
    expect(placed(state, place, [])).toBe(state);
  });
});

describe("a moved pin's form that gives way to the list", () => {
  const moving = startPlacing(openEditor(INITIAL_PANEL, pin), "move");

  it("stops following the map and opens no new pin's form on the next move", () => {
    const listed = showList(moving);
    expect(listed.placing).toBeNull();
    expect(placed(listed, place, [])).toBe(listed);
  });

  it("never turns a move into a new pin, whatever the panel shows", () => {
    const stale: PanelState = { ...moving, view: { kind: "list" } };
    expect(placed(stale, place, [])).toBe(stale);
  });
});

describe("a form cancelled during a move", () => {
  it("ends the move and gives the sheet back", () => {
    const moving = startPlacing(openEditor(selectPin(INITIAL_PANEL, pin), pin), "move");
    const state = cancelEditor(placed(moving, place, []));
    expect(state.placing).toBeNull();
    expect(state.view).toEqual({ kind: "sheet", pinId: pin.id, confirmingDelete: false });
    expect(state.focus).toBeNull();
  });
});

describe("a failure shown before a save", () => {
  const failed = saveFailed(openEditor(selectPin(INITIAL_PANEL, pin), pin), "failed");

  it("is gone when a new save starts, so a repeated failure shows up afresh", () => {
    expect(editorOf(saveStarted(failed))?.failure).toBeNull();
  });

  it("is gone once the pin is placed again", () => {
    expect(editorOf(placed(startPlacing(failed, "move"), place, []))?.failure).toBeNull();
  });

  it("stays while a new pin's point stays, and is gone once it moves", () => {
    const refused = saveFailed(placed(startPlacing(INITIAL_PANEL, "new"), place, []), "refused");
    expect(editorOf(placed(refused, place, []))?.failure).toBe("refused");
    const elsewhere = { point: { lat: 46.96, lon: 6.88 }, depthM: 12 };
    expect(editorOf(placed(refused, elsewhere, []))?.failure).toBeNull();
  });
});

describe("a move started from the sheet", () => {
  const sheet = selectPin(INITIAL_PANEL, pin);
  const moving = moveFromSheet(sheet, pin);

  it("opens the form of that pin with its point following the map", () => {
    expect(moving.view.kind).toBe("editor");
    expect(editorOf(moving)?.pinId).toBe(pin.id);
    expect(moving.placing).toBe("move");
    expect(moving.open).toBe(true);
  });

  it("centres the map on the pin", () => {
    expect(moving.focus?.point).toEqual(pin.point);
  });
});

describe("the map's way to a pin being moved", () => {
  const onSheet = goToPin(INITIAL_PANEL, pin);
  const moving = moveFromSheet(onSheet, pin);

  it("is kept when « Déplacer » is pressed while the map serves the sheet's request", () => {
    expect(focused(moving, onSheet.focus).focus).toEqual({ point: pin.point, key: 2 });
  });

  it("is cleared once the map has served it", () => {
    expect(focused(moving, moving.focus).focus).toBeNull();
  });
});
