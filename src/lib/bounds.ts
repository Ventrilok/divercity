import type { Wgs84 } from "./coords";

/** An extent in WGS84 degrees. */
export type Bounds = { west: number; south: number; east: number; north: number };

export const holds = ({ west, east, south, north }: Bounds, { lat, lon }: Wgs84) =>
  lon >= west && lon <= east && lat >= south && lat <= north;
