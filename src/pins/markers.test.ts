import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { pinMarkers } from "./markers";

const wreck: Pin = {
  id: "p1",
  siteId: "boudry",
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
    expect(pinMarkers([wreck], null, null, null)).toEqual([
      {
        id: "p1",
        siteId: "boudry",
        point: wreck.point,
        color: "var(--pin-epave)",
        icon: "anchor",
        name: "Épave du Lac",
        label: "Épave du Lac, Épave",
        kind: "Épave",
        depth: null,
        depthSource: null,
        selected: false,
      },
    ]);
  });

  it("draws a statue as a bust in its own colour", () => {
    expect(pinMarkers([{ ...wreck, type: "statue" }], null, null, null)[0]).toMatchObject({
      color: "var(--pin-statue)",
      icon: "bust",
      kind: "Statue",
    });
  });

  it("gives the depth and where it comes from, as the pin's sheet writes them", () => {
    const measured: Pin = { ...wreck, depthM: 12.5, depthSource: "measured" };
    const read: Pin = { ...wreck, depthM: 12.5, depthSource: "model" };
    expect(pinMarkers([measured], null, null, null)[0]).toMatchObject({
      depth: "12,5 m",
      depthSource: "mesurée en plongée",
    });
    expect(pinMarkers([read], null, null, null)[0]).toMatchObject({
      depth: "≈\u00a012,5 m",
      depthSource: "lue sur la carte",
    });
  });

  it("marks the chosen pin", () => {
    const markers = pinMarkers([wreck, hazard], "p1", null, null);
    expect(markers.map((marker) => marker.selected)).toEqual([true, false]);
  });

  it("moves the marker of an edited pin to the draft point and chooses it", () => {
    const point = { lat: 46.9, lon: 6.8 };
    const markers = pinMarkers([wreck, hazard], null, { pinId: "p1", point, type: "wreck" }, null);
    expect(markers).toHaveLength(2);
    expect(markers[0]).toMatchObject({ id: "p1", point, selected: true });
    expect(markers[1]).toMatchObject({ id: "p2", point: hazard.point, selected: false });
  });
});

describe("pinMarkers while a pin is placed", () => {
  const draft = { pinId: "p1", point: { lat: 46.9, lon: 6.8 }, type: "wreck" } as const;

  it("hides the moved pin's marker while it is being placed", () => {
    const ids = (placing: "move" | null) =>
      pinMarkers([wreck, hazard], null, draft, placing).map((marker) => marker.id);
    expect(ids("move")).toEqual(["p2"]);
    expect(ids(null)).toEqual(["p1", "p2"]);
  });

  it("hides the draft of a new pin while its point follows the map: the mark stands for it", () => {
    const fresh = { pinId: null, point: wreck.point, type: "" } as const;
    expect(pinMarkers([wreck], null, fresh, "new").map((marker) => marker.id)).toEqual(["p1"]);
  });
});
