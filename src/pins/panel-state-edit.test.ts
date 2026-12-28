import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { draftFromPin } from "./draft";
import { INITIAL_PANEL, cancelEditor, openEditor, selectPin } from "./panel-state";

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

describe("editing an existing pin", () => {
  const sheet = selectPin(INITIAL_PANEL, pin);
  const form = openEditor(sheet, pin);

  it("opens a form filled with the pin, keeping the pin as the base of the write", () => {
    expect(form.view).toEqual({
      kind: "editor",
      editor: {
        pinId: "wreck",
        base: pin,
        draft: draftFromPin(pin),
        failure: null,
        conflict: null,
        siteChosen: false,
        saveAsked: false,
        fromSheet: false,
      },
    });
    expect(form.open).toBe(true);
  });

  it("reopens the sheet of the pin when the form is cancelled", () => {
    const state = cancelEditor(form);
    expect(state.view).toEqual({ kind: "sheet", pinId: "wreck", confirmingDelete: false });
    expect(state.notice).toBeNull();
  });

  it("gives back the short card or the whole sheet, whichever showed before the form", () => {
    expect(cancelEditor(form).open).toBe(false);
    const unfolded = selectPin(INITIAL_PANEL, pin, { open: true });
    expect(cancelEditor(openEditor(unfolded, pin)).open).toBe(true);
    // The form folded meanwhile changes nothing to what showed before it.
    expect(cancelEditor({ ...openEditor(unfolded, pin), open: false }).open).toBe(true);
  });

  it("does not ask for the focus of the add button when the form is cancelled", () => {
    expect(cancelEditor(form).addFocus).toBe(sheet.addFocus);
  });
});
