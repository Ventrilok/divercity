import { describe, expect, it } from "vitest";
import { depthEdited } from "./draft";
import {
  INITIAL_PANEL,
  editDraft,
  placed,
  pointTyped,
  startPlacing,
  type PanelState,
} from "./panel-state";

const point = { lat: 46.95, lon: 6.87 };
const elsewhere = { lat: 46.96, lon: 6.88 };
const awaiting = { point, depthM: undefined };
const read = { point, depthM: 101.04 };
const form = placed(startPlacing(INITIAL_PANEL, "new"), awaiting, []);

function draftOf(state: PanelState) {
  if (state.view.kind !== "editor") throw new Error("No form");
  return state.view.editor.draft;
}
const typeDepth = (state: PanelState, text: string) =>
  editDraft(state, depthEdited(draftOf(state), text));
const cleared = typeDepth(typeDepth(form, "2"), "");

describe("a new pin's suggested depth", () => {
  it("fills a depth the diver has not touched, even after another field was typed", () => {
    const named = editDraft(form, { ...draftOf(form), name: "Épave" });
    expect(draftOf(placed(named, read, []))).toMatchObject({
      depthText: "101,0",
      depthSource: "model",
    });
  });

  it("stays empty when the reading of the same point ends after the diver cleared it", () => {
    expect(draftOf(placed(cleared, read, []))).toMatchObject({ depthText: "", depthSource: null });
  });

  it("stays empty once cleared, as the diver fills another field and the map reports the point again", () => {
    const suggested = placed(form, read, []);
    const emptied = typeDepth(suggested, "");
    const named = editDraft(emptied, { ...draftOf(emptied), name: "Épave" });
    const again = placed(placed(named, awaiting, []), read, []);
    expect(draftOf(again).depthText).toBe("");
  });

  // MapLibre computes the centre again at each step of a zoom: its last decimals change, the point does not.
  it("stays empty once cleared when the map only zooms", () => {
    const zoomed = { lat: point.lat + 1e-13, lon: point.lon - 1e-13 };
    const state = placed(cleared, { point: zoomed, depthM: undefined }, []);
    expect(draftOf(placed(state, { point: zoomed, depthM: 101 }, [])).depthText).toBe("");
  });

  it("comes back at the new place once the point moves", () => {
    const moved = placed(cleared, { point: elsewhere, depthM: undefined }, []);
    expect(draftOf(moved).depthText).toBe("");
    expect(draftOf(placed(moved, { point: elsewhere, depthM: 30 }, []))).toMatchObject({
      depthText: "30,0",
      depthSource: "model",
    });
  });

  it("comes back at a typed position", () => {
    const moved = pointTyped(cleared, elsewhere, []);
    expect(draftOf(placed(moved, { point: elsewhere, depthM: 30 }, [])).depthText).toBe("30,0");
  });

  it("gives way to the depth typed after clearing, here and at the next place", () => {
    const measured = placed(typeDepth(cleared, "21,4"), read, []);
    expect(draftOf(measured)).toMatchObject({ depthText: "21,4", depthSource: "measured" });
    expect(draftOf(placed(measured, { point: elsewhere, depthM: 30 }, [])).depthText).toBe("21,4");
  });

  it("fills when a reading that had failed succeeds at the same point", () => {
    const failed = placed(form, { point, depthM: null }, []);
    expect(draftOf(placed(failed, read, [])).depthText).toBe("101,0");
  });
});
