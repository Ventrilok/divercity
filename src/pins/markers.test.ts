import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { pinMarkers } from "./markers";

const wreck: Pin = {
  id: "p1",
  name: "Épave du Lac",
  type: "wreck",
  point: { lat: 46.95, lon: 6.85 },
  depthM: null,
  depthSource: null,
  note: "",
  updatedAt: "2026-12-05T10:00:00+00:00",
  authorName: null,
};
const hazard: Pin = { ...wreck, id: "p2", name: "Filet", type: "hazard" };

describe("pinMarkers", () => {
  it("describes a pin for the map", () => {
    expect(pinMarkers([wreck], null)).toEqual([
      {
        id: "p1",
        point: wreck.point,
        color: "#b5651d",
        name: "Épave du Lac",
        label: "Épave du Lac, Épave",
        selected: false,
      },
    ]);
  });

  it("marks the chosen pin", () => {
    const markers = pinMarkers([wreck, hazard], "p1");
    expect(markers.map((marker) => marker.selected)).toEqual([true, false]);
  });
});
