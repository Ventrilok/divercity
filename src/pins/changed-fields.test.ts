import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { changedFields } from "./changed-fields";

const pin: Pin = {
  id: "wreck",
  siteId: "boudry",
  name: "Épave",
  type: "wreck",
  point: { lat: 46.9, lon: 6.8 },
  depthM: 12.5,
  depthSource: "measured",
  note: "Bouée",
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
};

describe("changedFields", () => {
  it("finds nothing in the same pin, even when only the date differs", () => {
    expect(changedFields(pin, { ...pin, updatedAt: "2026-12-06T06:37:41+00:00" })).toEqual([]);
  });

  it("lists the name and the note in the order of the form", () => {
    expect(changedFields(pin, { ...pin, note: "Autre", name: "Autre épave" })).toEqual([
      "name",
      "note",
    ]);
  });

  it("sees a pin that moved on one axis only", () => {
    expect(changedFields(pin, { ...pin, point: { lat: 46.9, lon: 6.9 } })).toEqual(["position"]);
    expect(changedFields(pin, { ...pin, point: { lat: 47, lon: 6.8 } })).toEqual(["position"]);
  });

  it("sees the type change", () => {
    expect(changedFields(pin, { ...pin, type: "hazard" })).toEqual(["type"]);
  });

  it("sees a depth whose source alone changed, or whose value alone changed", () => {
    expect(changedFields(pin, { ...pin, depthSource: "model" })).toEqual(["depth"]);
    expect(changedFields(pin, { ...pin, depthM: 13 })).toEqual(["depth"]);
  });
});
