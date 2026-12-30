import { expect, it, vi } from "vitest";
import type { Pin } from "../data/pin-row";
import { NO_FACTS, type Site } from "../data/site-row";
import { pinResults } from "./pin-results";

const point = { lat: 46.9, lon: 6.8 };
const wreck: Pin = {
  id: "wreck",
  siteId: "boudry",
  name: "Barque",
  type: "wreck",
  point,
  depthM: 12.3,
  depthTyped: false,
  note: "",
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
  createdBy: null,
};
const boudry: Site = {
  id: "boudry",
  lakeId: null,
  facts: NO_FACTS,
  name: "Boudry plage",
  description: "",
  entry: point,
  updatedAt: wreck.updatedAt,
  authorName: null,
};
const details = (pin: Pin, sites: Site[]) =>
  pinResults([pin], sites, "barque", () => {}).map(({ detail }) => detail);

it("tells pins of the same name apart by their site and depth", () => {
  expect(details(wreck, [boudry])).toEqual(["Boudry plage · 12 m"]);
  expect(details({ ...wreck, depthM: null }, [boudry])).toEqual(["Boudry plage"]);
  // The sites may be read after the pins.
  expect(details(wreck, [])).toEqual(["12 m"]);
  expect(details({ ...wreck, depthM: null }, [])).toEqual([null]);
});

it("chooses its pin", () => {
  const choose = vi.fn();
  const settle = vi.fn();
  pinResults([wreck], [boudry], "bar", choose)[0]?.onChoose(settle);
  expect(choose).toHaveBeenCalledWith({ kind: "pin", pin: wreck, settle });
});
