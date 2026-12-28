import { expect, it } from "vitest";
import { lakeFromRow } from "./lake-row";

const row = { id: "rotsee", name: "Rotsee", tiles_url: "/tiles/rotsee" };

it("keeps a lake whose extent cannot be read, as the map still draws it", () => {
  const lake = { id: "rotsee", name: "Rotsee", tilesUrl: "/tiles/rotsee", bounds: null };
  expect(lakeFromRow({ ...row, bounds: "zz" })).toEqual(lake);
  expect(lakeFromRow({ ...row, bounds: null })).toEqual(lake);
});

it("keeps a water body without a depth map, as sites belong to it", () => {
  const doubs = { id: "doubs", name: "Doubs" };
  const lake = { ...doubs, tilesUrl: null, bounds: null };
  expect(lakeFromRow({ ...doubs, tiles_url: null, bounds: null })).toEqual(lake);
});
