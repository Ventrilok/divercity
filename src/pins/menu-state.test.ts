import { describe, expect, it, vi } from "vitest";
import type { Pin } from "../data/pin-row";
import { actOnPin, askDeleteFromMenu, editFromMenu, openFromMenu } from "./menu-state";
import { INITIAL_PANEL, openEditor, placed, startPlacing } from "./panel-state";

const pinNamed = (id: string, lat: number): Pin => ({
  id,
  siteId: "boudry",
  name: id,
  type: "wreck",
  point: { lat, lon: 6.8 },
  depthM: null,
  depthSource: null,
  note: "",
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
});
const wreck = pinNamed("wreck", 46.9);
const buoy = pinNamed("buoy", 46.95);
const buoyForm = openEditor(INITIAL_PANEL, buoy);
const newPinForm = placed(
  startPlacing(INITIAL_PANEL, "new"),
  { point: { lat: 46.95, lon: 6.87 }, depthM: null },
  [],
);
const NO_PIN = undefined;

describe("« Modifier » in a pin's menu", () => {
  it("opens the pin's form from the list, with the map brought to the pin", () => {
    const state = editFromMenu(INITIAL_PANEL, wreck);
    expect(state.view).toMatchObject({ kind: "editor", editor: { pinId: "wreck", base: wreck } });
    expect(state.open).toBe(true);
    expect(state.focus?.point).toEqual(wreck.point);
  });

  it("keeps a form open on another pin and asks to finish it first", () => {
    const state = editFromMenu(buoyForm, wreck);
    expect(state.view).toBe(buoyForm.view);
    expect(state.notice).toBe("finishEditing");
  });
});

describe("« Supprimer » in a pin's menu", () => {
  it("opens the pin's sheet with the deletion question asked", () => {
    const state = askDeleteFromMenu(INITIAL_PANEL, wreck);
    expect(state.view).toEqual({ kind: "sheet", pinId: "wreck", confirmingDelete: true });
    expect(state.open).toBe(true);
    expect(state.focus?.point).toEqual(wreck.point);
  });

  it("keeps a form open and asks to finish it first", () => {
    const state = askDeleteFromMenu(buoyForm, wreck);
    expect(state.view).toBe(buoyForm.view);
    expect(state.notice).toBe("finishEditing");
  });
});

describe("« Partager » in a pin's menu", () => {
  it("opens the pin's sheet, with the map brought to the pin", () => {
    const state = openFromMenu(INITIAL_PANEL, wreck);
    expect(state.view).toEqual({ kind: "sheet", pinId: "wreck", confirmingDelete: false });
    expect(state.open).toBe(false);
    expect(state.focus?.point).toEqual(wreck.point);
    expect(openFromMenu(INITIAL_PANEL, wreck, { open: true }).open).toBe(true);
  });

  it("keeps a form open and asks to finish it first", () => {
    const state = openFromMenu(buoyForm, wreck);
    expect(state.view).toBe(buoyForm.view);
    expect(state.notice).toBe("finishEditing");
  });
});

describe.each([
  ["Modifier", editFromMenu],
  ["Supprimer", askDeleteFromMenu],
  ["Partager", openFromMenu],
] as const)("« %s » on a marker that is no saved pin", (_, fromMenu) => {
  it("asks to finish the new pin's form first, on its own marker", () => {
    const state = fromMenu(newPinForm, NO_PIN);
    expect(state.view).toBe(newPinForm.view);
    expect(state.notice).toBe("finishEditing");
  });

  it("leaves the panel as it was for a pin gone since the menu opened", () => {
    expect(fromMenu(INITIAL_PANEL, NO_PIN)).toBe(INITIAL_PANEL);
  });
});

describe("the pin a marker tap opens", () => {
  it("is acted on while it is still there", () => {
    const act = vi.fn();
    actOnPin([buoy, wreck], "wreck", act);
    expect(act).toHaveBeenCalledWith(wreck);
  });

  it("is left alone once it is gone", () => {
    const act = vi.fn();
    actOnPin([buoy], "wreck", act);
    expect(act).not.toHaveBeenCalled();
  });
});
