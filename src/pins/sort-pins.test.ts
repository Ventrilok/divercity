import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { sortPins } from "./sort-pins";

const pin = (name: string, updatedAt: string, depthM: number | null): Pin => ({
  id: name,
  siteId: "boudry",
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

  it("orders the numbers in names by value, as the list on the map does", () => {
    const buoys = [pin("Bouée 10", "x", 1), pin("bouée 3", "x", 1), pin("Bouée 2", "x", 1)];
    expect(names(sortPins(buoys, "name"))).toEqual(["Bouée 2", "bouée 3", "Bouée 10"]);
  });

  it("keeps pins of the same name, date and depth in a fixed order", () => {
    const twins = [
      { ...pin("Bloc", "x", 5), id: "b" },
      { ...pin("Bloc", "x", 5), id: "a" },
    ];
    for (const order of ["updated", "name", "depth"] as const) {
      expect(sortPins(twins, order).map((one) => one.id)).toEqual(["a", "b"]);
    }
  });

  it("leaves the given list as it was", () => {
    sortPins(PINS, "name");
    expect(names(PINS)).toEqual(["Épave", "Bloc", "ancre"]);
  });
});
