import { describe, expect, it } from "vitest";
import { lv95ToWgs84 } from "./coords";
import { groupByScreen, UNGROUPED_FROM_ZOOM, zoomToSplit, zoomToStartSplit } from "./pin-groups";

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
    expect(UNGROUPED_FROM_ZOOM).toBe(17);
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

  it("groups nothing from zoom 17, even pins on the same spot", () => {
    const twins = [a, { ...a, id: "a2" }];
    expect(groupByScreen(twins, 16.9, RADIUS_PX).groups).toHaveLength(1);
    expect(groupByScreen(twins, 17, RADIUS_PX).groups).toEqual([]);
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
      pin("b", 2_557_030, 1_200_000),
      pin("c", 2_557_012, 1_200_090),
    ];
    const zoom = zoomToSplit(members, 14, RADIUS_PX);
    expect(zoom).toBeLessThan(UNGROUPED_FROM_ZOOM);
    expect(groupByScreen(members, zoom, RADIUS_PX).groups).toEqual([]);
    // Just enough: a little less and some still overlap.
    expect(groupByScreen(members, zoom - 0.2, RADIUS_PX).groups).not.toEqual([]);
  });

  it("stops at zoom 17 for pins that would come apart only closer in", () => {
    const a = pin("a", 2_557_000, 1_200_000);
    expect(zoomToSplit([a, { ...a, id: "a2" }], 14, RADIUS_PX)).toBe(UNGROUPED_FROM_ZOOM);
  });
});

describe("zoomToStartSplit", () => {
  const a = pin("a", 2_557_000, 1_200_000);

  it("gives the zoom where the first member leaves, the closest two still grouped", () => {
    const members = [a, pin("b", 2_557_010, 1_200_000), pin("c", 2_557_060, 1_200_000)];
    const zoom = zoomToStartSplit(members, 12, RADIUS_PX);
    expect(zoom).toBeGreaterThan(13);
    const { singles, groups } = groupByScreen(members, zoom, RADIUS_PX);
    expect(singles.map(({ id }) => id)).toEqual(["c"]);
    expect(groups).toHaveLength(1);
    expect(groupByScreen(members, zoom - 0.2, RADIUS_PX).singles).toEqual([]);
  });

  it("zooms in by a whole level at least, even when a member is about to leave", () => {
    expect(zoomToStartSplit([a, pin("c", 2_557_060, 1_200_000)], 14, RADIUS_PX)).toBe(15);
  });

  it("has no such zoom for members on the same spot", () => {
    expect(zoomToStartSplit([a, { ...a, id: "a2" }], 10, RADIUS_PX)).toBe(Infinity);
  });
});
