import { describe, expect, it } from "vitest";
import { lv95ToWgs84 } from "./coords";
import { groupByScreen, zoomToSplit } from "./pin-groups";

const RADIUS_PX = 26;
const pin = (id: string, e: number, n: number, selected = false) => ({
  id,
  point: lv95ToWgs84({ e, n }),
  selected,
});

describe("groupByScreen", () => {
  const a = pin("a", 2_557_000, 1_200_000);
  const b = pin("b", 2_557_010, 1_200_000);

  it("groups two pins 10 m apart at zoom 14, not at zoom 19", () => {
    expect(groupByScreen([a, b], 14, RADIUS_PX)).toEqual({
      singles: [],
      groups: [{ point: expect.anything(), members: [a, b] }],
    });
    expect(groupByScreen([a, b], 19, RADIUS_PX)).toEqual({ singles: [a, b], groups: [] });
  });

  it("never puts the selected pin in a group", () => {
    const chosen = { ...b, selected: true };
    expect(groupByScreen([a, chosen], 14, RADIUS_PX)).toEqual({ singles: [a, chosen], groups: [] });
  });

  it("groups nothing at the closest zoom, even pins on the same spot", () => {
    expect(groupByScreen([a, { ...a, id: "a2" }], 20, RADIUS_PX).groups).toEqual([]);
  });

  it("puts a group at the mean of its pins", () => {
    const c = pin("c", 2_557_020, 1_200_000);
    const [group] = groupByScreen([a, b, c], 14, RADIUS_PX).groups;
    expect(group?.point.lat).toBeCloseTo((a.point.lat + b.point.lat + c.point.lat) / 3, 9);
    expect(group?.point.lon).toBeCloseTo((a.point.lon + b.point.lon + c.point.lon) / 3, 9);
  });
});

describe("zoomToSplit", () => {
  it("gives a zoom where the group's pins all stand alone", () => {
    const members = [
      pin("a", 2_557_000, 1_200_000),
      pin("b", 2_557_010, 1_200_000),
      pin("c", 2_557_004, 1_200_030),
    ];
    const zoom = zoomToSplit(members, 14, RADIUS_PX);
    expect(zoom).toBeLessThan(20);
    expect(groupByScreen(members, zoom, RADIUS_PX).groups).toEqual([]);
    // Just enough: a little less and some still overlap.
    expect(groupByScreen(members, zoom - 0.2, RADIUS_PX).groups).not.toEqual([]);
  });

  it("stops at the closest zoom for pins on the same spot", () => {
    const a = pin("a", 2_557_000, 1_200_000);
    expect(zoomToSplit([a, { ...a, id: "a2" }], 14, RADIUS_PX)).toBe(20);
  });
});
