import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import {
  filterByPlace,
  linkedPlace,
  NO_LAKE,
  placesOfPins,
  sitesOfLake,
  type PlaceSite,
} from "./place-filter";

const sites: PlaceSite[] = [
  { id: "s1", lakeId: "l1", name: "Étoile" },
  { id: "s2", lakeId: "l1", name: "Bouée" },
  { id: "s3", lakeId: "l2", name: "Alpha" },
  { id: "s4", lakeId: null, name: "Aar" },
];
const base: Pin = {
  id: "",
  siteId: "",
  name: "Épave",
  type: "wreck",
  point: { lat: 46.95, lon: 6.85 },
  depthM: null,
  depthTyped: false,
  note: "",
  updatedAt: "2026-12-13T10:00:00+00:00",
  authorName: null,
  createdBy: null,
};
const pin = (id: string, siteId: string): Pin => ({ ...base, id, siteId });
const pins = [pin("a", "s1"), pin("b", "s2"), pin("c", "s3"), pin("d", "gone"), pin("e", "s4")];

describe("sitesOfLake", () => {
  it("lists the sites of the lake by name, or every site without a lake", () => {
    expect(sitesOfLake(sites, "l1").map((s) => s.name)).toEqual(["Bouée", "Étoile"]);
    expect(sitesOfLake(sites, "").map((s) => s.name)).toEqual(["Aar", "Alpha", "Bouée", "Étoile"]);
  });

  it("groups the sites without a water body under their own choice", () => {
    expect(sitesOfLake(sites, NO_LAKE).map((s) => s.name)).toEqual(["Aar"]);
  });
});

describe("linkedPlace", () => {
  it("is the site the address names, with its lake", () => {
    expect(linkedPlace(sites, "s3")).toEqual({ lakeId: "l2", siteId: "s3" });
    expect(linkedPlace(sites, "s4")).toEqual({ lakeId: NO_LAKE, siteId: "s4" });
  });

  it("is everything with no site, an unknown one, or before the sites are read", () => {
    const all = { lakeId: "", siteId: "" };
    expect(linkedPlace(sites, null)).toEqual(all);
    expect(linkedPlace(sites, "gone")).toEqual(all);
    expect(linkedPlace([], "s3")).toEqual(all);
  });
});

describe("placesOfPins", () => {
  const lakes = ["l1", "l2", "l3"].map((id) => ({
    id,
    name: id,
    names: { fr: id, de: null, en: null },
  }));
  const idsOf = (some: Pin[], lakeId = "", siteId = "") => {
    const places = placesOfPins(some, sites, lakes, { lakeId, siteId });
    return [places.lakes, places.sites].map((list) => list.map(({ id }) => id));
  };
  it("keeps the places that hold a pin", () => {
    expect(idsOf(pins)).toEqual([
      ["l1", "l2"],
      ["s1", "s2", "s3", "s4"],
    ]);
    expect(idsOf([pin("b", "s2")])).toEqual([["l1"], ["s2"]]);
  });
  it("keeps the chosen places, even without a pin left", () => {
    expect(idsOf([], "l2", "s3")).toEqual([["l2"], ["s3"]]);
    expect(idsOf([], "l3")).toEqual([["l3"], []]);
  });
});

describe("filterByPlace", () => {
  const ids = (lakeId: string, siteId: string) =>
    filterByPlace(pins, sites, lakeId, siteId).map((p) => p.id);
  it("keeps every pin when nothing is chosen", () => {
    expect(ids("", "")).toEqual(["a", "b", "c", "d", "e"]);
  });
  it("keeps the pins of the lake", () => {
    expect(ids("l1", "")).toEqual(["a", "b"]);
  });
  it("keeps the pins of the sites without a water body", () => {
    expect(ids(NO_LAKE, "")).toEqual(["e"]);
  });
  it("keeps the pins of the site", () => {
    expect(ids("", "s3")).toEqual(["c"]);
    expect(ids("l1", "s2")).toEqual(["b"]);
  });
});
