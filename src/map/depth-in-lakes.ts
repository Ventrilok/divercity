import type { Wgs84 } from "../lib/coords";

type Bounds = { minLon: number; maxLon: number; minLat: number; maxLat: number };
/** What the depth readout needs of a lake: its archive's rectangle and a reader of its tiles. */
export type CoveringLake = {
  archive: { getHeader: () => Promise<Bounds> };
  read: (point: Wgs84) => Promise<number | null>;
};

async function covers({ archive }: CoveringLake, { lat, lon }: Wgs84): Promise<boolean> {
  try {
    const { minLon, maxLon, minLat, maxLat } = await archive.getHeader();
    return lon >= minLon && lon <= maxLon && lat >= minLat && lat <= maxLat;
  } catch {
    // A missing archive covers nothing: its lake has no depth, the others still do.
    return false;
  }
}

/**
 * The first depth found among the lakes whose rectangle holds the point; `null` outside every lake. Rectangles
 * overlap (Neuchâtel's holds part of Lake Morat), so a lake without water at the point gives way to the next.
 */
export async function depthInLakes(
  lakes: Iterable<CoveringLake>,
  point: Wgs84,
): Promise<number | null> {
  for (const lake of lakes) {
    if (!(await covers(lake, point))) continue;
    const depthM = await lake.read(point);
    if (depthM !== null) return depthM;
  }
  return null;
}
