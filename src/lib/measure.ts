import type { Wgs84 } from "./coords";
import { magneticBearingDeg } from "./declination";
import { bearingDeg, distanceM } from "./geodesy";

export type Measurement = { flatM: number; magneticDeg: number | null; returnDeg: number | null };

const MIN_BEARING_DISTANCE_M = 1;

export function measureBetween(from: Wgs84, to: Wgs84, at: Date): Measurement {
  const flatM = distanceM(from, to);
  if (flatM < MIN_BEARING_DISTANCE_M) return { flatM, magneticDeg: null, returnDeg: null };
  const magneticDeg = magneticBearingDeg(bearingDeg(from, to), at);
  return { flatM, magneticDeg, returnDeg: (magneticDeg + 180) % 360 };
}
