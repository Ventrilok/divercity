import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import type { Site } from "../data/site-row";
import { lv95ToWgs84, wgs84ToLv95 } from "../lib/coords";
import { depthEdited, draftFromPin, fieldsFromDraft, newDraft } from "./draft";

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

describe("newDraft", () => {
  it("starts empty, with the model depth rounded to a tenth", () => {
    expect(newDraft({ point, depthM: 12.345 }, [])).toEqual({
      site: null,
      name: "",
      type: "",
      point,
      depthText: "12,3",
      depthSource: "model",
      note: "",
    });
  });

  it("has no depth and no source when the model has no depth there", () => {
    const draft = newDraft({ point, depthM: null }, []);
    expect(draft.depthText).toBe("");
    expect(draft.depthSource).toBeNull();
  });

  it("drops a depth that rounds below a tenth", () => {
    const draft = newDraft({ point, depthM: 0.04 }, []);
    expect(draft.depthText).toBe("");
    expect(draft.depthSource).toBeNull();
  });

  it("keeps a depth that rounds up to a tenth", () => {
    const draft = newDraft({ point, depthM: 0.06 }, []);
    expect(draft.depthText).toBe("0,1");
    expect(draft.depthSource).toBe("model");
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

describe("depthEdited", () => {
  const draft = newDraft({ point, depthM: 12.3 }, []);

  it("marks a typed depth as measured", () => {
    expect(depthEdited(draft, "21.4")).toEqual({
      ...draft,
      depthText: "21.4",
      depthSource: "measured",
    });
  });

  it("drops the source when the depth is cleared", () => {
    expect(depthEdited(draft, "")).toEqual({ ...draft, depthText: "", depthSource: null });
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

  it("reads the depth as a number rounded to a tenth", () => {
    const fields = fieldsFromDraft({ ...filled, depthText: "12.34", depthSource: "measured" });
    expect(fields?.depthM).toBe(12.3);
    expect(fields?.depthSource).toBe("measured");
  });

  it("reads a comma as a decimal point", () => {
    expect(fieldsFromDraft({ ...filled, depthText: "21,4", depthSource: "measured" })?.depthM).toBe(
      21.4,
    );
  });

  it("gives no depth for an empty text", () => {
    expect(fieldsFromDraft(filled)?.depthM).toBeNull();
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
    depthSource: "measured",
    note: "Bouée",
    updatedAt: "2026-12-05T06:37:41.209274+00:00",
    authorName: null,
  };

  it("copies the pin, writing the depth with a comma", () => {
    expect(draftFromPin(pin)).toEqual({
      site: "boudry",
      name: "Épave",
      type: "wreck",
      point,
      depthText: "12,5",
      depthSource: "measured",
      note: "Bouée",
    });
  });

  it("keeps the pin's site", () => {
    expect(fieldsFromDraft(draftFromPin(pin))?.siteId).toBe("boudry");
  });

  it("gives an empty depth text for a pin without depth", () => {
    const draft = draftFromPin({ ...pin, depthM: null, depthSource: null });
    expect(draft.depthText).toBe("");
    expect(draft.depthSource).toBeNull();
  });
});
