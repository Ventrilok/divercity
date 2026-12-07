import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { NEW_PIN_COLOR } from "../lib/pin-look";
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
    expect(pinMarkers([wreck], null, null, null)).toEqual([
      {
        id: "p1",
        point: wreck.point,
        color: "var(--pin-epave)",
        icon: "anchor",
        name: "Épave du Lac",
        label: "Épave du Lac, Épave",
        selected: false,
      },
    ]);
  });

  it("marks the chosen pin", () => {
    const markers = pinMarkers([wreck, hazard], "p1", null, null);
    expect(markers.map((marker) => marker.selected)).toEqual([true, false]);
  });

  it("adds a chosen marker for a new pin, in the colour of its type", () => {
    const point = { lat: 46.9, lon: 6.8 };
    const markers = pinMarkers([wreck], null, { pinId: null, point, type: "hazard" }, null);
    expect(markers).toHaveLength(2);
    expect(markers[1]).toEqual({
      id: "draft",
      point,
      color: "var(--pin-danger)",
      icon: "warning",
      name: "Nouvelle épingle",
      label: "Nouvelle épingle",
      selected: true,
    });
  });

  it("draws a new pin without a type as an orange plus", () => {
    const draft = { pinId: null, point: wreck.point, type: "" } as const;
    expect(pinMarkers([], null, draft, null)[0]).toMatchObject({
      color: NEW_PIN_COLOR,
      icon: "plus",
    });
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

  it("hides the draft of a new pin while it is being moved", () => {
    const fresh = { pinId: null, point: wreck.point, type: "" } as const;
    expect(pinMarkers([], null, fresh, "move")).toEqual([]);
  });
});
