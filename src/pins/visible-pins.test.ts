import { describe, expect, it } from "vitest";
import type { Pin, PinType } from "../data/pin-row";
import { countByType, sortedByName, visiblePins, withChosen } from "./visible-pins";

function pinNamed(name: string, type: PinType = "wreck"): Pin {
  return {
    id: name,
    siteId: "boudry",
    name,
    type,
    point: { lat: 46.9, lon: 6.8 },
    depthM: null,
    depthTyped: false,
    note: "",
    updatedAt: "2026-12-05T06:37:41.209274+00:00",
    authorName: null,
    createdBy: null,
  };
}

describe("sortedByName", () => {
  it("ignores case and accents and reads numbers as numbers", () => {
    const names = ["Zèbre", "épave", "Bouée 10", "Écluse", "Bouée 2", "Arbre"];
    expect(sortedByName(names.map((name) => pinNamed(name))).map((pin) => pin.name)).toEqual([
      "Arbre",
      "Bouée 2",
      "Bouée 10",
      "Écluse",
      "épave",
      "Zèbre",
    ]);
  });

  it("leaves the given list untouched", () => {
    const pins = [pinNamed("b"), pinNamed("a")];
    sortedByName(pins);
    expect(pins.map((pin) => pin.name)).toEqual(["b", "a"]);
  });
});

describe("visiblePins", () => {
  const pins = [pinNamed("B"), pinNamed("A", "hazard"), pinNamed("A"), pinNamed("C", "other")];

  it("keeps only the checked types, sorted by name", () => {
    const shown = visiblePins(pins, new Set<PinType>(["wreck"]));
    expect(shown.map((pin) => pin.name)).toEqual(["A", "B"]);
    expect(shown.every((pin) => pin.type === "wreck")).toBe(true);
  });

  it("shows nothing when no type is checked", () => {
    expect(visiblePins(pins, new Set())).toEqual([]);
  });
});

describe("withChosen", () => {
  const chosen = pinNamed("A", "hazard");
  const shown = [pinNamed("B")];

  it("adds the chosen pin when its type is filtered out", () => {
    expect(withChosen(shown, chosen)).toEqual([...shown, chosen]);
  });

  it("leaves the pins shown as they are when it is one of them, or when none is chosen", () => {
    expect(withChosen([chosen], chosen)).toEqual([chosen]);
    expect(withChosen(shown, null)).toEqual(shown);
  });
});

describe("countByType", () => {
  it("counts every pin of a type and leaves the others out", () => {
    const pins = [pinNamed("A"), pinNamed("B"), pinNamed("C", "hazard")];
    const counts = countByType(pins);
    expect(counts.get("wreck")).toBe(2);
    expect(counts.get("hazard")).toBe(1);
    expect(counts.get("other")).toBeUndefined();
  });
});
