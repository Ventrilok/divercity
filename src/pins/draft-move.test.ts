import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import type { Site } from "../data/site-row";
import { lv95ToWgs84, wgs84ToLv95 } from "../lib/coords";
import {
  depthEdited,
  draftFromPin,
  followedDraft,
  movedDraft,
  newDraft,
  restoredDraft,
} from "./draft";

const point = { lat: 46.95, lon: 6.87 };
const at = wgs84ToLv95(point);
const siteNorth = (id: string, northM: number): Site => ({
  id,
  lakeId: "neuchatel",
  name: id,
  entry: lv95ToWgs84({ e: at.e, n: at.n + northM }),
  updatedAt: "2026-12-13T08:00:00+00:00",
  description: "",
  authorName: null,
});

describe("movedDraft", () => {
  const elsewhere = { lat: 46.96, lon: 6.88 };
  const typed = { ...newDraft({ point, depthM: 5 }, []), name: "Épave", type: "wreck" as const };

  it("reads the model depth again at the new point", () => {
    const moved = movedDraft(typed, { point: elsewhere, depthM: 30.04 });
    expect(moved).toEqual({ ...typed, point: elsewhere, depthText: "30,0", depthSource: "model" });
  });

  it("leaves no depth when the model has none at the new point, but still follows the model", () => {
    const moved = movedDraft(typed, { point: elsewhere, depthM: null });
    expect(moved.depthText).toBe("");
    // The saved pin has no source without a depth: see panel-state-move.test.ts.
    expect(moved.depthSource).toBe("model");
  });

  it("keeps a measured depth and its source", () => {
    const measured = depthEdited(typed, "12,5");
    expect(movedDraft(measured, { point: elsewhere, depthM: 30 })).toEqual({
      ...measured,
      point: elsewhere,
    });
  });

  it("keeps the depth while the new point's depth is still being read", () => {
    expect(movedDraft(typed, { point: elsewhere, depthM: undefined })).toEqual({
      ...typed,
      point: elsewhere,
    });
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

  it("moves the point, reads the model depth there and takes the nearest site", () => {
    expect(followedDraft(typed, { point: south, depthM: 30.04 }, sites)).toEqual({
      ...typed,
      point: south,
      depthText: "30,0",
      depthSource: "model",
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

  it("gives a depth to a pin that had none, as the model has one at the new point", () => {
    const dry = newDraft({ point, depthM: null }, sites);
    const moved = followedDraft(dry, { point: south, depthM: 12.3 }, sites);
    expect(moved.depthText).toBe("12,3");
    expect(moved.depthSource).toBe("model");
  });

  it("keeps a measured depth", () => {
    const measured = depthEdited(typed, "12,5");
    const moved = followedDraft(measured, { point: south, depthM: 30 }, sites);
    expect(moved.depthText).toBe("12,5");
    expect(moved.depthSource).toBe("measured");
  });

  it("keeps the depth while the new point's depth is still being read", () => {
    const moved = followedDraft(typed, { point: south, depthM: undefined }, sites);
    expect(moved.point).toEqual(south);
    expect(moved.depthText).toBe("5,0");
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
    depthSource: "model",
    note: "",
    updatedAt: "2026-12-05T06:37:41.209274+00:00",
    authorName: null,
  };
  const elsewhere = { lat: 46.96, lon: 6.88 };
  const moved = movedDraft(
    { ...draftFromPin(pin), name: "Épave revue" },
    {
      point: elsewhere,
      depthM: 30,
    },
  );

  it("puts the pin's point and model depth back and keeps what was typed", () => {
    expect(restoredDraft(moved, pin)).toEqual({ ...draftFromPin(pin), name: "Épave revue" });
  });

  it("keeps a depth typed during the move", () => {
    const typed = depthEdited(moved, "12,5");
    expect(restoredDraft(typed, pin)).toEqual({ ...typed, point });
  });
});
