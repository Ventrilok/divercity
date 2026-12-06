export const BOUDRY = {
  id: "boudry",
  tilesPath: "/tiles/boudry",
  center: { lat: 46.952388, lon: 6.873768 },
  zoom: 14,
} as const;

export const MIN_ZOOM = 10;
export const MAX_ZOOM = 18;

export function tilesUrl(origin: string, file: "isobaths.pmtiles" | "depth.pmtiles"): string {
  return `${origin}${BOUDRY.tilesPath}/${file}`;
}

/** From this zoom, every pin shows its name beside the drop. */
export const NAMES_FROM_ZOOM = 16;
