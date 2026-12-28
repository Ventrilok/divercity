import { expect, it, vi } from "vitest";
import type { Lake } from "../data/lake-row";
import { lakeResults } from "./lake-results";

const bounds = { west: 6.12, south: 46.2, east: 6.93, north: 46.53 };
const leman: Lake = {
  id: "lacleman",
  name: "Léman",
  kind: "lake",
  tilesUrl: "/tiles/lacleman",
  bounds,
};

it("finds a lake by its name alone, and chooses its extent", () => {
  const choose = vi.fn();
  const settle = vi.fn();
  const results = lakeResults([leman], "leman", choose);
  expect(results).toMatchObject([{ name: "Léman", detail: null }]);
  results[0]?.onChoose(settle);
  expect(choose).toHaveBeenCalledWith({ kind: "lake", bounds, settle });
});

it("leaves out a lake whose extent cannot be read", () => {
  expect(lakeResults([{ ...leman, bounds: null }], "leman", () => {})).toEqual([]);
});
