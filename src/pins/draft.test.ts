import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { NO_FACTS, type Site } from "../data/site-row";
import { lv95ToWgs84, wgs84ToLv95 } from "../lib/coords";
import { draftFromPin, fieldsFromDraft, movedDraft, newDraft } from "./draft";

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

describe("newDraft", () => {
  it("starts empty, with the model depth rounded to a tenth", () => {
    expect(newDraft({ point, depthM: 12.345 }, [])).toEqual({
      site: null,
      name: "",
      type: "",
      point,
      depthM: 12.3,
      typedDepth: "",
      note: "",
    });
  });

  it("has no depth where the map has none, and waits for one being read", () => {
    expect(newDraft({ point, depthM: null }, []).depthM).toBeNull();
    expect(newDraft({ point, depthM: undefined }, []).depthM).toBeUndefined();
  });

  it("drops a depth that rounds below a tenth and keeps one that rounds up to it", () => {
    expect(newDraft({ point, depthM: 0.04 }, []).depthM).toBeNull();
    expect(newDraft({ point, depthM: 0.06 }, []).depthM).toBe(0.1);
  });

  it("chooses the nearest site at 900 m", () => {
    const sites = [siteNorth("far", 1500), siteNorth("near", 900)];
    expect(newDraft({ point, depthM: null }, sites).site).toBe("near");
  });

  it("chooses no site when the nearest is more than 1 km away", () => {
    const sites = [siteNorth("farther", 7000), siteNorth("nearest", 1010)];
    expect(newDraft({ point, depthM: null }, sites).site).toBeNull();
  });

  it("chooses no site when there is none", () => {
    expect(newDraft({ point, depthM: null }, []).site).toBeNull();
  });
});

describe("fieldsFromDraft", () => {
  const filled = {
    ...newDraft({ point, depthM: null }, [siteNorth("boudry", 0)]),
    name: "Épave",
    type: "wreck" as const,
  };

  it("trims the name", () => {
    expect(fieldsFromDraft({ ...filled, name: "  Épave  " })?.name).toBe("Épave");
  });

  it("keeps the depth to the tenth, or none", () => {
    expect(fieldsFromDraft({ ...filled, depthM: 12.3 })?.depthM).toBe(12.3);
    expect(fieldsFromDraft(filled)?.depthM).toBeNull();
  });

  it("keeps no depth after a failed read", () => {
    expect(fieldsFromDraft({ ...filled, depthM: "failed" })).toMatchObject({ depthM: null });
  });

  it("takes the typed depth where the map has none", () => {
    const typed = { ...filled, typedDepth: "12,5" };
    expect(fieldsFromDraft(typed)).toMatchObject({ depthM: 12.5, depthTyped: true });
    expect(fieldsFromDraft(filled)).toMatchObject({ depthM: null, depthTyped: false });
    expect(fieldsFromDraft({ ...filled, typedDepth: "500" })).toBeNull();
  });

  it("takes the map's depth over a typed one", () => {
    const mapped = { ...filled, typedDepth: "12", depthM: 30 };
    expect(fieldsFromDraft(mapped)).toMatchObject({ depthM: 30, depthTyped: false });
    expect(fieldsFromDraft({ ...mapped, typedDepth: "abc" })).toMatchObject({ depthM: 30 });
  });

  it("gives nothing while the depth is being read", () => {
    expect(fieldsFromDraft({ ...filled, depthM: undefined })).toBeNull();
  });

  it("gives nothing without a type", () => {
    expect(fieldsFromDraft({ ...filled, type: "" })).toBeNull();
  });

  it("gives nothing without a site", () => {
    expect(fieldsFromDraft({ ...filled, site: null })).toBeNull();
  });
});

describe("draftFromPin", () => {
  const pin: Pin = {
    id: "wreck",
    siteId: "boudry",
    name: "Épave",
    type: "wreck",
    point,
    depthM: 12.5,
    depthTyped: false,
    note: "Bouée",
    updatedAt: "2026-12-05T06:37:41.209274+00:00",
    authorName: null,
    createdBy: null,
  };

  it("copies the pin, its depth to the tenth", () => {
    expect(draftFromPin(pin)).toEqual({
      site: "boudry",
      name: "Épave",
      type: "wreck",
      point,
      depthM: 12.5,
      typedDepth: "",
      note: "Bouée",
    });
  });

  it("reads the map again for a typed depth, kept as text", () => {
    const draft = draftFromPin({ ...pin, depthTyped: true });
    expect(draft).toMatchObject({ depthM: undefined, typedDepth: "12.5" });
  });

  it("keeps a typed depth, moved or not, when the map cannot be read", () => {
    const typedPin = { ...pin, depthTyped: true };
    const kept = { depthM: 12.5, depthTyped: true };
    const failed = { ...draftFromPin(typedPin), depthM: "failed" as const };
    expect(fieldsFromDraft(failed, typedPin)).toMatchObject(kept);
    const moved = movedDraft(failed, { point: { lat: 46.96, lon: 6.88 }, depthM: "failed" });
    expect(fieldsFromDraft(moved, typedPin)).toMatchObject(kept);
    expect(fieldsFromDraft({ ...moved, typedDepth: "abc" }, typedPin)).toMatchObject(kept);
    expect(fieldsFromDraft({ ...moved, typedDepth: "abc" }, pin)).toMatchObject({ depthM: null });
  });

  it("reads the depth of a pin that has none", () => {
    expect(draftFromPin({ ...pin, depthM: null }).depthM).toBeUndefined();
  });

  it("keeps the pin's site", () => {
    expect(fieldsFromDraft(draftFromPin(pin))?.siteId).toBe("boudry");
  });
});
