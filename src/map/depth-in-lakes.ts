import type { Bounds } from "../lib/bounds";
import type { Wgs84 } from "../lib/coords";
import type { DepthRead } from "../lib/depth-read";

type Header = { minLon: number; maxLon: number; minLat: number; maxLat: number };
/** What a depth read needs of a lake: its declared extent, if known, its archive's rectangle and its tiles. */
export type CoveringLake = {
  bounds: Bounds | null;
  archive: { getHeader: () => Promise<Header> };
  read: (point: Wgs84) => Promise<DepthRead>;
};

const holds = ({ west, east, south, north }: Bounds, { lat, lon }: Wgs84) =>
  lon >= west && lon <= east && lat >= south && lat <= north;

async function depthInLake(
  { bounds, archive, read }: CoveringLake,
  point: Wgs84,
): Promise<DepthRead> {
  // The archive of a lake elsewhere is not even asked for: slow or missing, it says nothing of this point.
  if (bounds && !holds(bounds, point)) return null;
  try {
    const { minLon: west, maxLon: east, minLat: south, maxLat: north } = await archive.getHeader();
    if (!holds({ west, east, south, north }, point)) return null;
  } catch {
    return "failed";
  }
  return read(point);
}

/**
 * The first depth found among the lakes whose rectangle holds the point; `null` outside every lake. Rectangles
 * overlap (Neuchâtel's holds part of Lake Morat), so a lake without water at the point gives way to the next, as does
 * one that cannot be read; the read has failed when no other gives a depth.
 */
export async function depthInLakes(
  lakes: Iterable<CoveringLake>,
  point: Wgs84,
): Promise<DepthRead> {
  let failed = false;
  for (const lake of lakes) {
    const depthM = await depthInLake(lake, point);
    if (typeof depthM === "number") return depthM;
    if (depthM === "failed") failed = true;
  }
  return failed ? "failed" : null;
}
