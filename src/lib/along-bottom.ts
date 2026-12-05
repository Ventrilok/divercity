import type { Wgs84 } from "./coords";
import { distanceM } from "./geodesy";

const MAX_SEGMENTS = 2000;

/** Points about one metre apart on the straight line, both ends included. */
export function samplePoints(from: Wgs84, to: Wgs84): Wgs84[] {
  const segments = Math.min(MAX_SEGMENTS, Math.max(1, Math.ceil(distanceM(from, to))));
  const points: Wgs84[] = [from];
  for (let index = 1; index < segments; index++) {
    const share = index / segments;
    points.push({
      lat: from.lat + (to.lat - from.lat) * share,
      lon: from.lon + (to.lon - from.lon) * share,
    });
  }
  points.push(to);
  return points;
}

/** Length of the line following the bottom, or null if one depth is unknown. */
export function alongBottomM(
  points: readonly Wgs84[],
  depthsM: readonly (number | null)[],
): number | null {
  let totalM = 0;
  for (let index = 0; index < points.length - 1; index++) {
    const point = points[index];
    const nextPoint = points[index + 1];
    const depthM = depthsM[index];
    const nextDepthM = depthsM[index + 1];
    if (!point || !nextPoint || depthM == null || nextDepthM == null) return null;
    totalM += Math.hypot(distanceM(point, nextPoint), nextDepthM - depthM);
  }
  return totalM;
}
