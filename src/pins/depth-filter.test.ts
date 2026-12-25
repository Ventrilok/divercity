import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { depthLimit, upToDepth } from "./depth-filter";

const pin = (depthM: number | null): Pin => ({
  id: String(depthM),
  siteId: "boudry",
  name: "Bloc",
  type: "wreck",
  point: { lat: 46.95, lon: 6.87 },
  depthM,
  depthSource: depthM === null ? null : "measured",
  note: "",
  updatedAt: "2026-12-01T10:00:00+00:00",
  authorName: null,
});
const PINS = [4, 20, 20.4, 20.5, 31, null].map(pin);
const depths = (pins: readonly Pin[]) => pins.map((one) => one.depthM);

describe("upToDepth", () => {
  it("keeps the pins shown at the limit or less, without those that have no depth", () => {
    expect(depths(upToDepth(PINS, 20))).toEqual([4, 20, 20.4]);
  });

  it("rounds to the tenth first, whatever the noise in the number", () => {
    expect(depths(upToDepth([pin(20.499999999)], 20))).toEqual([]);
    expect(depths(upToDepth([pin(20.499999999)], 21))).toEqual([20.499999999]);
  });

  it("keeps every pin without a limit", () => {
    expect(upToDepth(PINS, null)).toEqual(PINS);
  });
});

describe("depthLimit", () => {
  it.each([
    ["20", 20],
    [" 20 ", 20],
    ["0", 0],
    ["12,5", 12.5],
    ["12.5", 12.5],
    ["12,", 12],
  ])("reads %j as %d m", (typed, limitM) => {
    expect(depthLimit(typed)).toBe(limitM);
  });

  it.each(["", " ", "abc", "-5", "20 m", ","])("sets no limit for %j", (typed) => {
    expect(depthLimit(typed)).toBeNull();
  });
});
