import { describe, expect, it } from "vitest";
import { deselectPin, INITIAL_PANEL, placed, startPlacing } from "./panel-state";

describe("the notice at the foot of the map", () => {
  it("drops a notice when the map is touched, as it covers the depth, and keeps the list or the form", () => {
    const listed = { ...INITIAL_PANEL, open: true, notice: "removed" as const };
    expect(deselectPin(listed)).toEqual({ ...listed, notice: null });
    const spot = { point: { lat: 46.95, lon: 6.87 }, depthM: 12.3 };
    const editing = {
      ...placed(startPlacing(INITIAL_PANEL, "new"), spot, []),
      notice: "finishEditing" as const,
    };
    expect(deselectPin(editing)).toEqual({ ...editing, notice: null });
  });
});
