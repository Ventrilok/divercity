import { describe, expect, it } from "vitest";
import { NO_FACTS, type Site } from "../data/site-row";
import { lv95ToWgs84 } from "../lib/coords";
import { siteChoice, siteLabel } from "./site-choice";

const at = { e: 2_557_000, n: 1_200_000 };
const point = lv95ToWgs84(at);
const siteNorth = (id: string, northM: number): Site => ({
  id,
  lakeId: "neuchatel",
  facts: NO_FACTS,
  name: id,
  entry: lv95ToWgs84({ e: at.e, n: at.n + northM }),
  updatedAt: "2026-12-15T08:00:00+00:00",
  description: "",
  authorName: null,
});
const near = siteNorth("near", 300);
const edge = siteNorth("edge", 990);
const far = siteNorth("far", 1500);

describe("siteChoice", () => {
  it("offers the sites within 1 km, the nearest first", () => {
    expect(siteChoice("near", [far, edge, near], point)).toEqual({
      inReach: [near, edge],
      tooFar: null,
      unlisted: false,
      problem: null,
    });
  });

  it("says there is no site to choose when none lies within 1 km", () => {
    expect(siteChoice(null, [far], point)).toMatchObject({ inReach: [], problem: "none" });
  });

  it("lets the diver choose while sites lie within 1 km", () => {
    expect(siteChoice(null, [near], point).problem).toBeNull();
  });

  it("keeps a chosen site farther than 1 km, as a problem", () => {
    expect(siteChoice("far", [far, near], point)).toEqual({
      inReach: [near],
      tooFar: far,
      unlisted: false,
      problem: "too-far",
    });
  });

  it("leaves a site it has not read to the database", () => {
    expect(siteChoice("unknown", [near], point)).toMatchObject({
      tooFar: null,
      unlisted: true,
      problem: null,
    });
  });
});

describe("siteLabel", () => {
  const lakes = [
    { id: "neuchatel", name: "Lac de Neuchâtel" },
    { id: "morat", name: "Lac de Morat" },
  ];
  const plage = { ...near, name: "Plage" };
  const twin = { ...edge, name: "plage", lakeId: "morat" };

  it("adds its water body to each of two sites of the same name, whatever the capitals", () => {
    const listed = [plage, far, twin];
    expect(listed.map((site) => siteLabel(site, listed, lakes))).toEqual([
      "Plage · Lac de Neuchâtel",
      "far",
      "plage · Lac de Morat",
    ]);
  });

  it("keeps the name alone while nobody has said the water body, or the list is unread", () => {
    const unsaid = { ...twin, lakeId: null };
    expect(siteLabel(unsaid, [plage, unsaid], lakes)).toBe("plage");
    expect(siteLabel(plage, [plage, twin], [])).toBe("Plage");
  });
});
