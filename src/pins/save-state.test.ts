import { describe, expect, it } from "vitest";
import { INITIAL_PANEL, placed, saveStarted, startPlacing, type PanelState } from "./panel-state";
import { askSave, depthGivenUp } from "./save-state";

const point = { lat: 46.95, lon: 6.87 };
const reading = placed(startPlacing(INITIAL_PANEL, "new"), { point, depthM: undefined }, []);

function editorOf(state: PanelState) {
  if (state.view.kind !== "editor") throw new Error("No form");
  return state.view.editor;
}

describe("a save asked while the depth is being read", () => {
  it("still waits once the depth is read, until the save starts", () => {
    const read = placed(askSave(reading), { point, depthM: 101.04 }, []);
    expect(editorOf(read)).toMatchObject({ saveAsked: true, draft: { depthM: 101 } });
    expect(editorOf(saveStarted(read)).saveAsked).toBe(false);
  });
});

describe("a depth that takes too long to read", () => {
  it("is given up, so the pin can be saved without one", () => {
    expect(editorOf(depthGivenUp(reading)).draft.depthM).toBeNull();
  });

  it("still fills when it comes at last", () => {
    const late = placed(depthGivenUp(reading), { point, depthM: 101.04 }, []);
    expect(editorOf(late).draft.depthM).toBe(101);
  });

  it("leaves a depth already read alone", () => {
    const read = placed(reading, { point, depthM: 12.3 }, []);
    expect(depthGivenUp(read)).toEqual(read);
  });
});
