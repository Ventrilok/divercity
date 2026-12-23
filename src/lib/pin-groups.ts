// Pins that would overlap on screen at a zoom, merged into groups: our own small grouping, as MapLibre's needs the
// pins as a map layer rather than as markers.

import type { Wgs84 } from "./coords";

type Groupable = { point: Wgs84; selected: boolean };

/** From this zoom no pin is grouped: close enough to tell pins apart, as the owner chose on the test site. */
export const UNGROUPED_FROM_ZOOM = 17;
export type PinGroup<T> = { point: Wgs84; members: T[] };

// Where a point sits in the whole world drawn at a zoom, in screen pixels: Web Mercator, 512 px tiles as MapLibre.
function worldPx({ lat, lon }: Wgs84, zoom: number): { x: number; y: number } {
  const worldSizePx = 512 * 2 ** zoom;
  const latRad = (lat * Math.PI) / 180;
  return {
    x: ((lon + 180) / 360) * worldSizePx,
    y: ((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2) * worldSizePx,
  };
}

const apartPx = (a: Wgs84, b: Wgs84, zoom: number) => {
  const pa = worldPx(a, zoom);
  const pb = worldPx(b, zoom);
  return Math.hypot(pa.x - pb.x, pa.y - pb.y);
};

const meanOf = (points: readonly Wgs84[]): Wgs84 => ({
  lat: points.reduce((sum, point) => sum + point.lat, 0) / points.length,
  lon: points.reduce((sum, point) => sum + point.lon, 0) / points.length,
});

/**
 * Each pin joins the first group whose first pin lies within `radiusPx` on screen, else starts its own. The selected
 * pin always stands alone, and from zoom 17 every pin does. Singles keep the order they came in.
 */
export function groupByScreen<T extends Groupable>(
  items: readonly T[],
  zoom: number,
  radiusPx: number,
): { singles: T[]; groups: PinGroup<T>[] } {
  const drafts: { first: Wgs84; members: T[] }[] = [];
  if (zoom < UNGROUPED_FROM_ZOOM) {
    for (const item of items.filter((one) => !one.selected)) {
      const near = drafts.find(({ first }) => apartPx(first, item.point, zoom) <= radiusPx);
      if (near) near.members.push(item);
      else drafts.push({ first: item.point, members: [item] });
    }
  }
  const grouped = drafts.map(({ members }) => members).filter((members) => members.length > 1);
  const inGroup = new Set(grouped.flat());
  return {
    singles: items.filter((item) => !inGroup.has(item)),
    groups: grouped.map((members) => ({ point: meanOf(members.map((one) => one.point)), members })),
  };
}

/** The zoom where the group's two closest pins come apart on screen, a little beyond, at most zoom 17. */
export function zoomToSplit(members: readonly Groupable[], zoom: number, radiusPx: number): number {
  let closestPx = Infinity;
  members.forEach((a, index) => {
    for (const b of members.slice(index + 1))
      closestPx = Math.min(closestPx, apartPx(a.point, b.point, zoom));
  });
  // On-screen distances double with each zoom step.
  return Math.min(UNGROUPED_FROM_ZOOM, zoom + Math.log2(radiusPx / closestPx) + 0.1);
}

/**
 * The zoom where the first member leaves its group, a little beyond, and one level closer at least, so that a tap is
 * seen to act; `Infinity` when all share one spot.
 */
export function zoomToStartSplit(
  members: readonly Groupable[],
  zoom: number,
  radiusPx: number,
): number {
  const [first] = members;
  // A group holds while every member is within the radius of its first one (see groupByScreen).
  const farthestPx = first
    ? Math.max(...members.map(({ point }) => apartPx(first.point, point, zoom)))
    : 0;
  return zoom + Math.max(1, Math.log2(radiusPx / farthestPx) + 0.1);
}
