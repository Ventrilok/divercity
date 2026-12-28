import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { linkedPinId, openLinkedPin } from "./linked-pin";
import { INITIAL_PANEL, openEditor } from "./panel-state";

const PIN_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_ID = "22222222-2222-4222-8222-222222222222";

const pin: Pin = {
  id: PIN_ID,
  siteId: "boudry",
  name: "Épave",
  type: "wreck",
  point: { lat: 46.95, lon: 6.87 },
  depthM: null,
  depthTyped: false,
  note: "",
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
  createdBy: null,
};

describe("openLinkedPin", () => {
  it("opens the sheet of a pin that exists", () => {
    const state = openLinkedPin(INITIAL_PANEL, [pin], PIN_ID);
    expect(state.view).toEqual({ kind: "sheet", pinId: PIN_ID, confirmingDelete: false });
    expect(state.open).toBe(false);
    expect(state.focus?.point).toEqual(pin.point);
  });

  it("says so when the pin does not exist", () => {
    const state = openLinkedPin(INITIAL_PANEL, [pin], OTHER_ID);
    expect(state.notice).toBe("missing");
    expect(state.open).toBe(true);
    expect(state.view).toEqual({ kind: "list" });
  });
});

describe("linkedPinId", () => {
  it("is the waiting pin first", () => {
    expect(linkedPinId(OTHER_ID, openLinkedPin(INITIAL_PANEL, [pin], PIN_ID))).toBe(OTHER_ID);
  });

  it("is the pin of the open sheet", () => {
    expect(linkedPinId(null, openLinkedPin(INITIAL_PANEL, [pin], PIN_ID))).toBe(PIN_ID);
  });

  it("is the pin of a form on an existing pin", () => {
    expect(linkedPinId(null, openEditor(INITIAL_PANEL, pin))).toBe(PIN_ID);
  });

  it("is nothing on the list", () => {
    expect(linkedPinId(null, INITIAL_PANEL)).toBeNull();
  });
});
