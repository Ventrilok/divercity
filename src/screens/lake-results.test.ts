import { expect, it, vi } from "vitest";
import type { Lake } from "../data/lake-row";
import { NO_FACTS, type Site } from "../data/site-row";
import { lakeResults } from "./lake-results";

const bounds = { west: 6.12, south: 46.2, east: 6.93, north: 46.53 };
const leman: Lake = {
  id: "lacleman",
  name: "Léman",
  names: { fr: "Léman", de: "Genfersee", en: "Lake Geneva" },
  kind: "lake",
  tilesUrl: "/tiles/lacleman",
  bounds,
};

const sarine: Lake = {
  id: "sarine",
  name: "La Sarine",
  names: { fr: "La Sarine", de: "Saane", en: null },
  kind: "river",
  tilesUrl: null,
  bounds: null,
};
const siteAt = (lat: number, lon: number, lakeId = "sarine"): Site => ({
  id: `${lat}`,
  lakeId,
  name: "Pont",
  description: "",
  facts: NO_FACTS,
  entry: { lat, lon },
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
});

it("finds a lake by its name alone, and chooses its extent", () => {
  const choose = vi.fn();
  const settle = vi.fn();
  const results = lakeResults([leman], [siteAt(46.4, 6.5, "lacleman")], "leman", choose);
  expect(results).toMatchObject([{ name: "Léman", detail: null }]);
  results[0]?.onChoose(settle);
  expect(choose).toHaveBeenCalledWith({ kind: "lake", bounds, settle });
});

it("leaves out a lake whose extent cannot be read", () => {
  expect(lakeResults([{ ...leman, bounds: null }], [], "leman", () => {})).toEqual([]);
});

it("finds a water body without a depth map by its sites, and chooses 1 km around them all", () => {
  const choose = vi.fn();
  const sites = [siteAt(46.8, 7.1), siteAt(46.7, 7.2), siteAt(47.5, 9, "rhin")];
  const results = lakeResults([sarine], sites, "sari", choose);
  expect(results).toMatchObject([{ name: "La Sarine", detail: "Rivière · 2 sites" }]);
  results[0]?.onChoose(() => {});
  const { bounds: shown } = choose.mock.calls[0]?.[0] ?? {};
  // 1 km is 0.009° of latitude and, here, 0.0131° of longitude.
  expect(shown.south).toBeCloseTo(46.691, 3);
  expect(shown.north).toBeCloseTo(46.809, 3);
  expect(shown.west).toBeCloseTo(7.0869, 3);
  expect(shown.east).toBeCloseTo(7.2131, 3);
});

it("counts a single site, and says « Lac » for a lake without a depth map", () => {
  const lake: Lake = { ...sarine, kind: "lake" };
  expect(lakeResults([lake], [siteAt(46.8, 7.1)], "sari", () => {})).toMatchObject([
    { detail: "Lac · 1 site" },
  ]);
});

it("leaves out a water body with neither a depth map nor a site", () => {
  expect(lakeResults([sarine], [siteAt(47.5, 9, "rhin")], "sari", () => {})).toEqual([]);
});

it("says the other name a water body was found by, before the kind and the sites", () => {
  const detailOf = (lake: Lake, query: string) =>
    lakeResults([lake], [siteAt(46.8, 7.1)], query, () => {}).map(({ name, detail }) => [
      name,
      detail,
    ]);
  expect(detailOf(leman, "genf")).toEqual([["Léman", "Genfersee"]]);
  expect(detailOf(sarine, "saa")).toEqual([["La Sarine", "Saane · Rivière · 1 site"]]);
  // Of two other names, the one that starts with the text.
  expect(detailOf(leman, "gen")).toEqual([["Léman", "Genfersee"]]);
  // The name shown holds the text too: nothing to explain.
  expect(detailOf(leman, "l")).toEqual([["Léman", null]]);
  const german = { ...leman, name: "Genfersee" };
  expect(detailOf(german, "genf")).toEqual([["Genfersee", null]]);
  expect(detailOf(german, "leman")).toEqual([["Genfersee", "Léman"]]);
});
