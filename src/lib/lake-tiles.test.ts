import { expect, it } from "vitest";
import { mappedLakes } from "./lake-tiles";

it("keeps the water bodies that have a depth map, even one whose extent could not be read", () => {
  const neuchatel = {
    id: "neuchatel",
    name: "Neuchâtel",
    tilesUrl: "/tiles/neuchatel",
    bounds: null,
  };
  const doubs = { id: "doubs", name: "Doubs", tilesUrl: null, bounds: null };
  expect(mappedLakes([doubs, neuchatel])).toEqual([neuchatel]);
});
