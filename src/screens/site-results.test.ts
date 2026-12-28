import { expect, it, vi } from "vitest";
import { NO_FACTS, type Site } from "../data/site-row";
import { siteResults } from "./site-results";

const site = (name: string, lakeId: string | null): Site => ({
  id: name,
  lakeId,
  facts: NO_FACTS,
  name,
  description: "",
  entry: { lat: 46.9, lon: 6.8 },
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
});
const boudry = site("Boudry plage", "neuchatel");
const river = site("Vieille plage", null);
const lakes = [{ id: "neuchatel", name: "Lac de Neuchâtel", tilesUrl: "/tiles/neuchatel" }];

it("names the lake of each site found, and none outside a lake", () => {
  const found = (query: string, read = lakes) =>
    siteResults([river, boudry], read, query, () => {}).map(({ name, detail }) => [name, detail]);
  expect(found("PLAGE")).toEqual([
    ["Boudry plage", "Lac de Neuchâtel"],
    ["Vieille plage", null],
  ]);
  // The lakes may be read after the sites.
  expect(found("boudry", [])).toEqual([["Boudry plage", null]]);
});

it("chooses its site", () => {
  const choose = vi.fn();
  const settle = vi.fn();
  siteResults([boudry], lakes, "bou", choose)[0]?.onChoose(settle);
  expect(choose).toHaveBeenCalledWith({ kind: "site", site: boudry, settle });
});
