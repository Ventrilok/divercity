import { PMTiles } from "pmtiles";
import type { LakeTiles } from "../lib/lake-tiles";
import type { Wgs84 } from "../lib/coords";
import { depthInLakes } from "./depth-in-lakes";
import { createDepthReader } from "./depth-reader";
import { pmtilesProtocol } from "./setup";
import { lakeFileUrl } from "./site";
import { loadTileImage } from "./tile-image";

type LakeDepth = { archive: PMTiles; read: (point: Wgs84) => Promise<number | null> };

const registered = new Map<string, LakeDepth>();

/** One archive and one depth reader per lake, the archive being the one the map's depth source reads. */
export function registerLakes(lakes: readonly LakeTiles[], origin: string): void {
  for (const lake of lakes) {
    const url = lakeFileUrl(origin, lake, "depth.pmtiles");
    if (registered.has(url)) continue;
    // Same URL as the map's depth source, so the map and the reader share one archive and one header read.
    const archive = new PMTiles(url);
    pmtilesProtocol.add(archive);
    const read = createDepthReader((zoom, x, y) => loadTileImage(archive, zoom, x, y));
    registered.set(url, { archive, read });
  }
}

/** The depth in the lakes whose archive covers the point; `null` outside every lake. */
export function readDepth(point: Wgs84): Promise<number | null> {
  return depthInLakes(registered.values(), point);
}
