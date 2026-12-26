import { PMTiles } from "pmtiles";
import type { Bounds } from "../lib/bounds";
import type { LakeTiles } from "../lib/lake-tiles";
import type { Wgs84 } from "../lib/coords";
import type { DepthRead } from "../lib/depth-read";
import { depthInLakes, type CoveringLake } from "./depth-in-lakes";
import { createDepthReader } from "./depth-reader";
import { pmtilesProtocol } from "./setup";
import { lakeFileUrl } from "./site";
import { loadTileImage } from "./tile-image";

const registered = new Map<string, CoveringLake>();

function openLake(url: string, bounds: Bounds | null): void {
  // Same URL as the map's depth source, so the map and the reader share one archive and one header read.
  const archive = new PMTiles(url);
  pmtilesProtocol.add(archive);
  const read = createDepthReader((zoom, x, y) => loadTileImage(archive, zoom, x, y));
  registered.set(url, { bounds, archive, read });
}

/** One archive and one depth reader per lake, the archive being the one the map's depth source reads. */
export function registerLakes(
  lakes: readonly (LakeTiles & { bounds: Bounds | null })[],
  origin: string,
): void {
  for (const lake of lakes) {
    const url = lakeFileUrl(origin, lake, "depth.pmtiles");
    if (!registered.has(url)) openLake(url, lake.bounds);
  }
}

/** Opens the archives afresh: `pmtiles` keeps a failed or hanging request for good, and answers it again. */
export function retryDepths(): void {
  for (const [url, { bounds }] of registered) openLake(url, bounds);
}

/** The depth in the lakes whose archive covers the point; `null` outside every lake. */
export function tryDepth(point: Wgs84): Promise<DepthRead> {
  return depthInLakes(registered.values(), point);
}

/** The same for the label under the cursor and the measure, which show a failed read as no depth. */
export async function readDepth(point: Wgs84): Promise<number | null> {
  const depthM = await tryDepth(point);
  return depthM === "failed" ? null : depthM;
}
