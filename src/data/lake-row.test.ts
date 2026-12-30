import { expect, it } from "vitest";
import { lakeFromRow } from "./lake-row";

const rotsee = { id: "rotsee", name: "Rotsee", kind: "lake" } as const;
const row = { ...rotsee, name_de: null, name_en: null, tiles_url: "/tiles/rotsee" };
const names = { fr: "Rotsee", de: null, en: null };

it("keeps a lake whose extent cannot be read, as the map still draws it", () => {
  const lake = { ...rotsee, names, tilesUrl: "/tiles/rotsee", bounds: null };
  expect(lakeFromRow({ ...row, bounds: "zz" })).toEqual(lake);
  expect(lakeFromRow({ ...row, bounds: null })).toEqual(lake);
});

it("keeps a water body without a depth map, as sites belong to it", () => {
  const doubs = { id: "doubs", name: "Doubs", kind: "river" } as const;
  const names = { fr: "Doubs", de: "Dub", en: "River Doubs" };
  const lake = { ...doubs, names, tilesUrl: null, bounds: null };
  const translated = { ...doubs, name_de: "Dub", name_en: "River Doubs" };
  expect(lakeFromRow({ ...translated, tiles_url: null, bounds: null })).toEqual(lake);
});
