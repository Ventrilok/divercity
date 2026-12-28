import { describe, expect, it } from "vitest";
import {
  editDraft,
  INITIAL_PANEL,
  placed,
  saveStarted,
  startPlacing,
  type PanelState,
} from "./panel-state";
import { askSave, depthAsked, depthGivenUp, depthRead } from "./save-state";

const point = { lat: 46.95, lon: 6.87 };
const reading = placed(startPlacing(INITIAL_PANEL, "new"), { point, depthM: undefined }, []);

function editorOf(state: PanelState) {
  if (state.view.kind !== "editor") throw new Error("No form");
  return state.view.editor;
}

describe("the depth read at the form's point", () => {
  it("is kept to the tenth, and a failed read as failed", () => {
    expect(editorOf(depthRead(reading, point, 101.04)).draft.depthM).toBe(101);
    expect(editorOf(depthRead(reading, point, null)).draft.depthM).toBeNull();
    expect(editorOf(depthRead(reading, point, "failed")).draft.depthM).toBe("failed");
  });

  it("stays when the diver types just as it comes, before the form shows it", () => {
    const typed = editDraft(depthRead(reading, point, 101.04), { name: "Épave" });
    expect(editorOf(typed).draft).toMatchObject({ name: "Épave", depthM: 101 });
  });

  it("is dropped once the point has moved on", () => {
    const elsewhere = { point: { lat: 46.96, lon: 6.88 }, depthM: undefined };
    const moved = placed(reading, elsewhere, []);
    expect(editorOf(depthRead(moved, point, 101)).draft.depthM).toBeUndefined();
  });
});

describe("a save asked while the depth is being read", () => {
  it("still waits once the depth is read, until the save starts", () => {
    const read = depthRead(askSave(reading), point, 101.04);
    expect(editorOf(read)).toMatchObject({ saveAsked: true, draft: { depthM: 101 } });
    expect(editorOf(saveStarted(read)).saveAsked).toBe(false);
  });
});

describe("a depth that takes too long to read", () => {
  it("is said unread, not absent", () => {
    expect(editorOf(depthGivenUp(reading)).draft.depthM).toBe("failed");
  });

  it("still fills when it comes at last", () => {
    expect(editorOf(depthRead(depthGivenUp(reading), point, 101.04)).draft.depthM).toBe(101);
  });

  it("is being read again after « Réessayer »", () => {
    expect(editorOf(depthAsked(depthGivenUp(reading))).draft.depthM).toBeUndefined();
  });

  it("leaves a depth already read alone", () => {
    const read = depthRead(reading, point, 12.3);
    expect(depthGivenUp(read)).toEqual(read);
  });
});
