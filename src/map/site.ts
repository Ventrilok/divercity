import type { LakeTiles } from "../lib/lake-tiles";

/** Where the map opens: Boudry plage. */
export const START = {
  center: { lat: 46.952388, lon: 6.873768 },
  zoom: 14,
} as const;

/** Far enough out to see every Swiss lake at once and hop from one site to another. */
export const MIN_ZOOM = 7;

/** The last zoom level the depth and isobath PMTiles hold (pipeline MAX_ZOOM); closer in, MapLibre enlarges it. */
export const TILES_MAX_ZOOM = 16;

export function lakeFileUrl(
  origin: string,
  lake: LakeTiles,
  file: "isobaths.pmtiles" | "depth.pmtiles",
): string {
  return `${origin}${lake.tilesUrl}/${file}`;
}

/** From this zoom, every pin shows its name beside the drop. */
export const NAMES_FROM_ZOOM = 16;

/**
 * From this zoom, the near view: pins show. Further out, the 1 km around a site fits under a thumb (1 km is about
 * 77 px at the lake's latitude), so its pins fold into its label as a count.
 */
export const NEAR_FROM_ZOOM = 13;
