import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { conflicted, conflictReloaded } from "./conflict-state";
import { draftFromPin } from "./draft";
import {
  INITIAL_PANEL,
  cancelEditor,
  editDraft,
  openEditor,
  saveFailed,
  selectPin,
  type PanelState,
} from "./panel-state";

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
const theirs: Pin = { ...pin, note: "Version B", updatedAt: "2026-12-05T07:00:00+00:00" };

function editorOf(state: PanelState) {
  if (state.view.kind !== "editor") throw new Error("No form open");
  return state.view.editor;
}

const typed = editDraft(openEditor(selectPin(INITIAL_PANEL, pin), pin), {
  ...draftFromPin(pin),
  note: "Version A",
});

describe("a save refused because the pin changed meanwhile", () => {
  const state = conflicted(typed, theirs);
  const editor = editorOf(state);

  it("names the fields that changed since the version the diver read", () => {
    expect(editor.conflict).toEqual({ kind: "changed", fields: ["note"] });
  });

  it("takes the reloaded pin as the base of the next save and keeps the draft", () => {
    expect(editor.base).toBe(theirs);
    expect(editor.draft.note).toBe("Version A");
    expect(editor.failure).toBeNull();
  });

  it("names no field when only the date changed", () => {
    const only = conflicted(typed, { ...pin, updatedAt: "2026-12-05T07:00:00+00:00" });
    expect(editorOf(only).conflict).toEqual({ kind: "changed", fields: [] });
  });

  it("keeps the message while the diver types", () => {
    const again = editDraft(state, { ...editor.draft, note: "Version A2" });
    expect(editorOf(again).conflict).toEqual({ kind: "changed", fields: ["note"] });
  });

  it("names the fields changed since the last reload on a second conflict", () => {
    const second = conflicted(state, { ...theirs, name: "Épave 2" });
    expect(editorOf(second).conflict).toEqual({ kind: "changed", fields: ["name"] });
  });

  it("goes back to the sheet when cancelled", () => {
    expect(cancelEditor(state).view).toEqual({
      kind: "sheet",
      pinId: "wreck",
      confirmingDelete: false,
    });
  });

  it("is replaced by the failure of a later save that fails otherwise", () => {
    const failed = editorOf(saveFailed(state, "failed"));
    expect(failed.failure).toBe("failed");
    expect(failed.conflict).toBeNull();
  });
});

describe("a save refused because the pin was deleted meanwhile", () => {
  const state = conflicted(typed, null);

  it("says so and keeps the draft", () => {
    expect(editorOf(state).conflict).toEqual({ kind: "deleted" });
    expect(editorOf(state).draft.note).toBe("Version A");
  });

  it("stays deleted after a changed conflict was shown first", () => {
    const first = conflicted(typed, theirs);
    expect(editorOf(conflicted(first, null)).conflict).toEqual({ kind: "deleted" });
  });

  it("goes back to the list and the add button when cancelled, as the sheet is gone", () => {
    const cancelled = cancelEditor(state);
    expect(cancelled.view).toEqual({ kind: "list" });
    expect(cancelled.addFocus).toBe(typed.addFocus + 1);
  });
});

describe("the reload that follows a refused save", () => {
  const other: Pin = { ...pin, id: "other", name: "Autre" };

  it("reports a plain failure when the reload failed, never a deletion, and keeps the draft", () => {
    const editor = editorOf(conflictReloaded(typed, null));
    expect(editor.failure).toBe("failed");
    expect(editor.conflict).toBeNull();
    expect(editor.draft.note).toBe("Version A");
  });

  it("says the pin was deleted when the reload no longer holds it", () => {
    expect(editorOf(conflictReloaded(typed, [other])).conflict).toEqual({ kind: "deleted" });
  });

  it("names the changed fields when the reload holds a newer version of the pin", () => {
    const editor = editorOf(conflictReloaded(typed, [other, theirs]));
    expect(editor.conflict).toEqual({ kind: "changed", fields: ["note"] });
    expect(editor.base).toBe(theirs);
  });
});
