import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { withPin } from "./with-pin";

const pin = (id: string, name: string): Pin => ({
  id,
  siteId: "boudry",
  name,
  type: "wreck",
  point: { lat: 46.9, lon: 6.8 },
  depthM: null,
  depthTyped: false,
  note: "",
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
  createdBy: null,
});

describe("withPin", () => {
  const wreck = pin("wreck", "Épave");
  const loaded = { status: "loaded" as const, pins: [wreck] };

  it("adds a new pin to the loaded list", () => {
    const buoy = pin("buoy", "Bouée");
    expect(withPin(loaded, buoy)).toEqual({ status: "loaded", pins: [wreck, buoy] });
  });

  it("puts a changed pin in place of its former version", () => {
    const renamed = pin("wreck", "Épave du Lac");
    expect(withPin(loaded, renamed)).toEqual({ status: "loaded", pins: [renamed] });
  });

  it("leaves a list that was never read as it is", () => {
    expect(withPin({ status: "failed" }, wreck)).toEqual({ status: "failed" });
    expect(withPin({ status: "loading" }, wreck)).toEqual({ status: "loading" });
  });
});
