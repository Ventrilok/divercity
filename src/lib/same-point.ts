import type { Wgs84 } from "./coords";

// A map zoom computes its centre again and changes the last decimals: a tenth of a millimetre is no move.
const STILL_DEG = 1e-9;

export const samePoint = (a: Wgs84, b: Wgs84) =>
  Math.abs(a.lat - b.lat) < STILL_DEG && Math.abs(a.lon - b.lon) < STILL_DEG;
