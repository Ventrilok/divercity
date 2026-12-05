import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { sortedByName } from "./visible-pins";

function pinNamed(name: string): Pin {
  return {
    id: name,
    name,
    type: "wreck",
    point: { lat: 46.9, lon: 6.8 },
    depthM: null,
    depthSource: null,
    note: "",
    updatedAt: "2026-12-05T06:37:41.209274+00:00",
    authorName: null,
  };
}

describe("sortedByName", () => {
  it("ignores case and accents and reads numbers as numbers", () => {
    const names = ["Zèbre", "épave", "Bouée 10", "Écluse", "Bouée 2", "Arbre"];
    expect(sortedByName(names.map(pinNamed)).map((pin) => pin.name)).toEqual([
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
