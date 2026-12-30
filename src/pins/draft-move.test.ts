import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { NO_FACTS, type Site } from "../data/site-row";
import { lv95ToWgs84, wgs84ToLv95 } from "../lib/coords";
import { draftFromPin, followedDraft, movedDraft, newDraft, restoredDraft } from "./draft";

const point = { lat: 46.95, lon: 6.87 };
const at = wgs84ToLv95(point);
const siteNorth = (id: string, northM: number): Site => ({
  id,
  lakeId: "neuchatel",
  facts: NO_FACTS,
  name: id,
  entry: lv95ToWgs84({ e: at.e, n: at.n + northM }),
  updatedAt: "2026-12-13T08:00:00+00:00",
  description: "",
  authorName: null,
});

describe("movedDraft", () => {
  const elsewhere = { lat: 46.96, lon: 6.88 };
  const typed = { ...newDraft({ point, depthM: 5 }, []), name: "Épave", type: "wreck" as const };

  it("takes the depth of the new point", () => {
    const moved = movedDraft(typed, { point: elsewhere, depthM: 30.04 });
    expect(moved).toEqual({ ...typed, point: elsewhere, depthM: 30 });
  });

  it("keeps a typed depth, and never makes the map's a typed one", () => {
    const place = { point: elsewhere, depthM: null };
    expect(movedDraft({ ...typed, typedDepth: "12" }, place).typedDepth).toBe("12");
    expect(movedDraft(typed, place).typedDepth).toBe("");
  });

  it("has no depth where the map has none", () => {
    expect(movedDraft(typed, { point: elsewhere, depthM: null }).depthM).toBeNull();
  });

  it("drops the old point's depth while the new one is being read", () => {
    expect(movedDraft(typed, { point: elsewhere, depthM: undefined }).depthM).toBeUndefined();
  });

  it("leaves the site alone", () => {
    const onSite = { ...typed, site: "boudry" };
    expect(movedDraft(onSite, { point: elsewhere, depthM: 30 }).site).toBe("boudry");
  });
});

describe("followedDraft", () => {
  const sites = [siteNorth("north", 900), siteNorth("south", -2000)];
  // 2.9 km south of the start: the south site, 900 m away, is now the nearest.
  const south = lv95ToWgs84({ e: at.e, n: at.n - 2900 });
  const typed = { ...newDraft({ point, depthM: 5 }, sites), name: "Épave", type: "wreck" as const };

  it("moves the point, takes the depth there and takes the nearest site", () => {
    expect(followedDraft(typed, { point: south, depthM: 30.04 }, sites)).toEqual({
      ...typed,
      point: south,
      depthM: 30,
      site: "south",
    });
  });

  it("drops the site once no site lies within 1 km of the point", () => {
    const between = lv95ToWgs84({ e: at.e, n: at.n - 550 });
    expect(followedDraft(typed, { point: between, depthM: 30 }, sites).site).toBeNull();
  });

  it("keeps the site the diver chose", () => {
    expect(followedDraft(typed, { point: south, depthM: 30 }, null).site).toBe("north");
  });
});

describe("restoredDraft", () => {
  const pin: Pin = {
    id: "wreck",
    siteId: "boudry",
    name: "Épave",
    type: "wreck",
    point,
    depthM: 5,
    depthTyped: false,
    note: "",
    updatedAt: "2026-12-05T06:37:41.209274+00:00",
    authorName: null,
    createdBy: null,
  };
  const elsewhere = { lat: 46.96, lon: 6.88 };
  const moved = movedDraft(
    { ...draftFromPin(pin), name: "Épave revue" },
    {
      point: elsewhere,
      depthM: 30,
    },
  );

  it("puts the pin's point and depth back and keeps what was typed", () => {
    expect(restoredDraft(moved, pin)).toEqual({ ...draftFromPin(pin), name: "Épave revue" });
  });

  it("reads the depth again for a pin that has none", () => {
    expect(restoredDraft(moved, { ...pin, depthM: null }).depthM).toBeUndefined();
  });
});
