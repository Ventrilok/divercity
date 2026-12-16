// Conversions between Swiss LV95 (EPSG:2056) and WGS84, using swisstopo's approximate formulas.
// Accuracy is about 1 m, enough for display and export. The map itself works in WGS84.

export interface Lv95 {
  /** Easting in metres, around 2 600 000. */
  e: number;
  /** Northing in metres, around 1 200 000. */
  n: number;
}

export interface Wgs84 {
  /** Latitude in decimal degrees. */
  lat: number;
  /** Longitude in decimal degrees. */
  lon: number;
}

const ARC_UNIT_TO_DEGREES = 100 / 36;

export function lv95ToWgs84({ e, n }: Lv95): Wgs84 {
  const y = (e - 2_600_000) / 1_000_000;
  const x = (n - 1_200_000) / 1_000_000;

  const lon = 2.6779094 + 4.728982 * y + 0.791484 * y * x + 0.1306 * y * x * x - 0.0436 * y * y * y;
  const lat =
    16.9023892 +
    3.238272 * x -
    0.270978 * y * y -
    0.002528 * x * x -
    0.0447 * y * y * x -
    0.014 * x * x * x;

  return { lat: lat * ARC_UNIT_TO_DEGREES, lon: lon * ARC_UNIT_TO_DEGREES };
}

export function wgs84ToLv95({ lat, lon }: Wgs84): Lv95 {
  const phi = (lat * 3600 - 169_028.66) / 10_000;
  const lambda = (lon * 3600 - 26_782.5) / 10_000;

  const e =
    2_600_072.37 +
    211_455.93 * lambda -
    10_938.51 * lambda * phi -
    0.36 * lambda * phi * phi -
    44.54 * lambda * lambda * lambda;
  const n =
    1_200_147.07 +
    308_807.95 * phi +
    3_745.25 * lambda * lambda +
    76.63 * phi * phi -
    194.56 * lambda * lambda * phi +
    119.79 * phi * phi * phi;

  return { e, n };
}

// shortcut: LV03 is LV95 less these, off by 1 to 2 m, fine for dive pins; use swisstopo's own transformation if
// metres ever matter.
export const LV03_OFFSET: Lv95 = { e: 2_000_000, n: 1_000_000 };
