import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { newDraft } from "./draft";
import { removed } from "./deletion-state";
import { INITIAL_PANEL, openEditor, placed, selectPin, startPlacing } from "./panel-state";

const pin: Pin = {
  id: "wreck",
  name: "Épave",
  type: "wreck",
  point: { lat: 46.9, lon: 6.8 },
  depthM: null,
  depthSource: null,
  note: "",
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
};
const place = { point: { lat: 46.95, lon: 6.87 }, depthM: 12.3 };
const newForm = {
  kind: "editor",
  editor: { pinId: null, base: null, draft: newDraft(place), failure: null, conflict: null },
};

describe("a long press with no placement under way", () => {
  it("opens the form of a new pin at the pressed point, even on a closed panel", () => {
    const state = placed(INITIAL_PANEL, place);
    expect(state.view).toEqual(newForm);
    expect(state.open).toBe(true);
    expect(state.placing).toBeNull();
  });

  it("replaces the sheet of a pin with the form of a new pin", () => {
    expect(placed(selectPin(INITIAL_PANEL, pin), place).view).toEqual(newForm);
  });

  it("keeps the form in progress and asks to finish it", () => {
    const form = { ...openEditor(INITIAL_PANEL, pin), open: false };
    const state = placed(form, place);
    expect(state.view).toEqual(form.view);
    expect(state.notice).toBe("finishEditing");
    expect(state.open).toBe(true);
  });

  it("still places a new pin as before while placing", () => {
    expect(placed(startPlacing(INITIAL_PANEL, "new"), place).view).toEqual(newForm);
  });

  it("drops an old notice when it opens the form of a new pin", () => {
    expect(placed(removed(INITIAL_PANEL), place).notice).toBeNull();
  });
});

describe("a tap on a marker while a form is open", () => {
  const folded = { ...openEditor(INITIAL_PANEL, pin), open: false };

  it("unfolds the panel so the request to finish the form can be read", () => {
    const state = selectPin(folded, pin);
    expect(state.notice).toBe("finishEditing");
    expect(state.open).toBe(true);
  });

  it("leaves the panel folded during a move", () => {
    const state = selectPin(startPlacing(folded, "move"), pin);
    expect(state.notice).toBe("finishEditing");
    expect(state.open).toBe(false);
  });
});
