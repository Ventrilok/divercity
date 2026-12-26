import type { Wgs84 } from "./coords";
import { magneticBearingDeg } from "./declination";
import { bearingDeg, distanceM } from "./geodesy";

export type Measurement = {
  flatM: number;
  /** From the true north, as the map is drawn; the two others, for a compass, are magnetic. */
  trueDeg: number | null;
  magneticDeg: number | null;
  returnDeg: number | null;
};

const MIN_BEARING_DISTANCE_M = 1;

export function measureBetween(from: Wgs84, to: Wgs84, at: Date): Measurement {
  const flatM = distanceM(from, to);
  if (flatM < MIN_BEARING_DISTANCE_M)
    return { flatM, trueDeg: null, magneticDeg: null, returnDeg: null };
  const trueDeg = bearingDeg(from, to);
  const magneticDeg = magneticBearingDeg(trueDeg, at);
  return { flatM, trueDeg, magneticDeg, returnDeg: (magneticDeg + 180) % 360 };
}
