import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { INITIAL_PANEL, selectPin, showList, shownPin, togglePanel } from "./panel-state";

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
    });
  });

  it("opens the sheet and the panel, and asks to centre on the pin", () => {
    expect(selectPin(INITIAL_PANEL, first)).toEqual({
      view: { kind: "sheet", pinId: "first" },
      open: true,
      focus: { point: first.point, key: 1 },
      lastPinId: "first",
    });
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
    expect(back.open).toBe(true);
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
});
