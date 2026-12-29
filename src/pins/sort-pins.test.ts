import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { pressedOrder, sortDirection, sortPins, type PinOrder, type PinSorting } from "./sort-pins";

const pin = (name: string, updatedAt: string, depthM: number | null): Pin => ({
  id: name,
  siteId: "boudry",
  name,
  type: "wreck",
  point: { lat: 46.95, lon: 6.87 },
  depthM,
  depthTyped: false,
  note: "",
  updatedAt,
  authorName: null,
  createdBy: null,
});

const PINS = [
  pin("Épave", "2026-12-01T10:00:00+00:00", 18.5),
  pin("Bloc", "2026-12-06T10:00:00+00:00", null),
  pin("ancre", "2026-12-03T10:00:00+00:00", 6),
];
const by = (order: PinOrder, reversed = false) => ({ order, reversed });
const SEEN: Record<string, string> = { ancre: "2026-12-04", Épave: "2026-12-20" };
const sorted = (pins: readonly Pin[], sorting: PinSorting) =>
  sortPins(pins, sorting, ({ name }) => SEEN[name] ?? null);
const names = (pins: readonly Pin[]) => pins.map((one) => one.name);

describe("sortPins", () => {
  it("puts the latest change first", () => {
    expect(names(sorted(PINS, by("updated")))).toEqual(["Bloc", "ancre", "Épave"]);
  });

  it("orders names as French reads them, whatever the case and accents", () => {
    expect(names(sorted(PINS, by("name")))).toEqual(["ancre", "Bloc", "Épave"]);
  });

  it("puts the shallowest first and pins without a depth last", () => {
    expect(names(sorted(PINS, by("depth")))).toEqual(["ancre", "Épave", "Bloc"]);
  });

  it("reverses each order, pins without a depth still last", () => {
    expect(names(sorted(PINS, by("updated", true)))).toEqual(["Épave", "ancre", "Bloc"]);
    expect(names(sorted(PINS, by("name", true)))).toEqual(["Épave", "Bloc", "ancre"]);
    expect(names(sorted(PINS, by("depth", true)))).toEqual(["Épave", "ancre", "Bloc"]);
  });

  it("puts the latest seen first, and pins never seen last both ways", () => {
    expect(names(sorted(PINS, by("seen")))).toEqual(["Épave", "ancre", "Bloc"]);
    expect(names(sorted(PINS, by("seen", true)))).toEqual(["ancre", "Épave", "Bloc"]);
  });

  it("orders the numbers in names by value, as the list on the map does", () => {
    const buoys = [pin("Bouée 10", "x", 1), pin("bouée 3", "x", 1), pin("Bouée 2", "x", 1)];
    expect(names(sorted(buoys, by("name")))).toEqual(["Bouée 2", "bouée 3", "Bouée 10"]);
  });

  it("keeps pins of the same name, date and depth in a fixed order", () => {
    const twins = [
      { ...pin("Bloc", "x", 5), id: "b" },
      { ...pin("Bloc", "x", 5), id: "a" },
    ];
    for (const order of ["updated", "name", "depth", "seen"] as const) {
      expect(sorted(twins, by(order)).map((one) => one.id)).toEqual(["a", "b"]);
    }
  });

  it("leaves the given list as it was", () => {
    sorted(PINS, by("name"));
    expect(names(PINS)).toEqual(["Épave", "Bloc", "ancre"]);
  });
});

describe("pressedOrder", () => {
  it("reverses the order already in use, and back", () => {
    expect(pressedOrder(by("depth"), "depth")).toEqual(by("depth", true));
    expect(pressedOrder(by("depth", true), "depth")).toEqual(by("depth"));
  });

  it("starts another order in its first direction", () => {
    expect(pressedOrder(by("depth", true), "name")).toEqual(by("name"));
  });
});

describe("sortDirection", () => {
  it("goes down from the latest change, up from A and from the shallowest", () => {
    expect(sortDirection(by("updated"))).toBe("descending");
    expect(sortDirection(by("updated", true))).toBe("ascending");
    expect(sortDirection(by("seen"))).toBe("descending");
    expect(sortDirection(by("name"))).toBe("ascending");
    expect(sortDirection(by("depth", true))).toBe("descending");
  });
});
