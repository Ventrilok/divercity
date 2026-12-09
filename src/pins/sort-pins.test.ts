import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { sortPins } from "./sort-pins";

const pin = (name: string, updatedAt: string, depthM: number | null): Pin => ({
  id: name,
  name,
  type: "wreck",
  point: { lat: 46.95, lon: 6.87 },
  depthM,
  depthSource: depthM === null ? null : "measured",
  note: "",
  updatedAt,
  authorName: null,
});

const PINS = [
  pin("Épave", "2026-12-01T10:00:00+00:00", 18.5),
  pin("Bloc", "2026-12-06T10:00:00+00:00", null),
  pin("ancre", "2026-12-03T10:00:00+00:00", 6),
];
const names = (pins: readonly Pin[]) => pins.map((one) => one.name);

describe("sortPins", () => {
  it("puts the latest change first", () => {
    expect(names(sortPins(PINS, "updated"))).toEqual(["Bloc", "ancre", "Épave"]);
  });

  it("orders names as French reads them, whatever the case and accents", () => {
    expect(names(sortPins(PINS, "name"))).toEqual(["ancre", "Bloc", "Épave"]);
  });

  it("puts the shallowest first and pins without a depth last", () => {
    expect(names(sortPins(PINS, "depth"))).toEqual(["ancre", "Épave", "Bloc"]);
  });

  it("leaves the given list as it was", () => {
    sortPins(PINS, "name");
    expect(names(PINS)).toEqual(["Épave", "Bloc", "ancre"]);
  });
});
