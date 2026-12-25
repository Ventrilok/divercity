import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { INITIAL_PANEL, openEditor, selectPin } from "./panel-state";
import { sightingRefused } from "./sighting-state";

const pin: Pin = {
  id: "wreck",
  siteId: "boudry",
  name: "Épave",
  type: "wreck",
  point: { lat: 46.9, lon: 6.8 },
  depthM: null,
  note: "",
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
  createdBy: null,
};
const onSheet = selectPin(INITIAL_PANEL, pin);
const inForm = openEditor(onSheet, pin);

describe("a sighting refused", () => {
  it("closes the sheet of a pin deleted meanwhile and says so", () => {
    const state = sightingRefused(onSheet, "in-use", []);
    expect(state.view).toEqual({ kind: "list" });
    expect(state.notice).toBe("missing");
  });

  it("gives the limit, a lost session and any other failure a sentence each, on the same sheet", () => {
    for (const [failure, notice] of [
      ["limited", "sightingsLimited"],
      ["signed-out", "sightingSignedOut"],
      ["failed", "failed"],
    ] as const) {
      expect(sightingRefused(onSheet, failure, null)).toEqual({ ...onSheet, notice });
    }
  });

  it("is said beside an open form, which stays", () => {
    for (const failure of ["in-use", "limited"] as const) {
      expect(sightingRefused(inForm, failure, []).view).toBe(inForm.view);
      expect(sightingRefused(inForm, failure, []).notice).not.toBeNull();
    }
  });
});
