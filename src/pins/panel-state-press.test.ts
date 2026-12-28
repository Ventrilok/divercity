import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { newDraft } from "./draft";
import {
  cancelEditor,
  INITIAL_PANEL,
  openEditor,
  placed,
  selectPin,
  startPlacing,
  startPlacingAt,
} from "./panel-state";

const pin: Pin = {
  id: "wreck",
  siteId: "boudry",
  name: "Épave",
  type: "wreck",
  point: { lat: 46.9, lon: 6.8 },
  depthM: null,
  depthTyped: false,
  note: "",
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
  createdBy: null,
};
const place = { point: { lat: 46.95, lon: 6.87 }, depthM: 12.3 };
const newForm = {
  kind: "editor",
  editor: {
    pinId: null,
    base: null,
    draft: newDraft(place, []),
    failure: null,
    conflict: null,
    siteChosen: false,
    saveAsked: false,
    fromSheet: false,
  },
};

describe("a pressed point", () => {
  const point = { lat: 46.95, lon: 6.87 };

  it("starts a new pin at a pressed point and centres the map there", () => {
    const state = startPlacingAt(INITIAL_PANEL, point);
    expect(state.placing).toBe("new");
    expect(state.open).toBe(true);
    expect(state.focus).toEqual({ point, key: 1 });
  });

  it("asks for a new focus each time, even at the same point", () => {
    const first = startPlacingAt(INITIAL_PANEL, point);
    expect(startPlacingAt(first, point).focus?.key).toBe(2);
  });

  it("refuses a pressed point while a form is open", () => {
    const form = { ...openEditor(INITIAL_PANEL, pin), open: false };
    const state = startPlacingAt(form, point);
    expect(state.notice).toBe("finishEditing");
    expect(state.open).toBe(true);
    expect(state.placing).toBeNull();
    expect(state.focus).toBe(form.focus);
    expect(state.view).toEqual(form.view);
  });

  it("opens the form of a new pin at the first point under the mark", () => {
    expect(placed(startPlacingAt(INITIAL_PANEL, point), place, []).view).toEqual(newForm);
  });
});

describe("cancelling the form of a pin added at a pressed point", () => {
  const point = { lat: 46.95, lon: 6.87 };

  it("goes back to the list and gives the focus to adding a pin", () => {
    const state = cancelEditor(placed(startPlacingAt(INITIAL_PANEL, point), place, []));
    expect(state.placing).toBeNull();
    expect(state.view).toEqual({ kind: "list" });
    expect(state.addFocus).toBe(1);
  });
});

describe("a tap on a marker while a form is open", () => {
  const folded = { ...openEditor(INITIAL_PANEL, pin), open: false };

  it("unfolds the panel so the request to finish the form can be read", () => {
    const state = selectPin(folded, pin);
    expect(state.notice).toBe("finishEditing");
    expect(state.open).toBe(true);
  });

  it("unfolds it during a move too", () => {
    const state = selectPin({ ...startPlacing(folded, "move"), open: false }, pin);
    expect(state.notice).toBe("finishEditing");
    expect(state.open).toBe(true);
  });
});
