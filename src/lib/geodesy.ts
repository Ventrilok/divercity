import type { Bounds } from "./bounds";
import type { Wgs84 } from "./coords";

const SEMI_MAJOR_AXIS_M = 6_378_137;
const FLATTENING = 1 / 298.257223563;
const ECCENTRICITY_SQUARED = FLATTENING * (2 - FLATTENING);
const RAD_PER_DEG = Math.PI / 180;

// Local plane on the WGS84 ellipsoid at the mean latitude. Over a few kilometres at Boudry this matches
// geographiclib (used by map.geo.admin.ch) to the millimetre.
function localOffsetsM(from: Wgs84, to: Wgs84): { eastM: number; northM: number } {
  const meanLatRad = ((from.lat + to.lat) / 2) * RAD_PER_DEG;
  const w = Math.sqrt(1 - ECCENTRICITY_SQUARED * Math.sin(meanLatRad) ** 2);
  const meridianRadiusM = (SEMI_MAJOR_AXIS_M * (1 - ECCENTRICITY_SQUARED)) / w ** 3;
  const primeVerticalRadiusM = SEMI_MAJOR_AXIS_M / w;
  return {
    eastM: primeVerticalRadiusM * Math.cos(meanLatRad) * (to.lon - from.lon) * RAD_PER_DEG,
    northM: meridianRadiusM * (to.lat - from.lat) * RAD_PER_DEG,
  };
}

export function distanceM(from: Wgs84, to: Wgs84): number {
  const { eastM, northM } = localOffsetsM(from, to);
  return Math.hypot(eastM, northM);
}

/** Geographic bearing from `from` to `to`, in [0, 360). */
export function bearingDeg(from: Wgs84, to: Wgs84): number {
  const { eastM, northM } = localOffsetsM(from, to);
  return (Math.atan2(eastM, northM) / RAD_PER_DEG + 360) % 360;
}

/** The square that reaches `radiusM` north, south, east and west of the point. */
export function boundsAround({ lat, lon }: Wgs84, radiusM: number): Bounds {
  // One degree each way, the point at its mean latitude: the offsets are metres per degree there.
  const perDegree = localOffsetsM({ lat: lat - 0.5, lon }, { lat: lat + 0.5, lon: lon + 1 });
  const east = radiusM / perDegree.eastM;
  const north = radiusM / perDegree.northM;
  return { west: lon - east, south: lat - north, east: lon + east, north: lat + north };
}

/** The smallest bounds that reach `radiusM` around each of the points; `null` without any. */
export function boundsAroundAll(points: readonly Wgs84[], radiusM: number): Bounds | null {
  if (points.length === 0) return null;
  const around = points.map((point) => boundsAround(point, radiusM));
  return {
    west: Math.min(...around.map(({ west }) => west)),
    south: Math.min(...around.map(({ south }) => south)),
    east: Math.max(...around.map(({ east }) => east)),
    north: Math.max(...around.map(({ north }) => north)),
  };
}
