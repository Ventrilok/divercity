import { PMTiles } from "pmtiles";
import { createDepthReader } from "./depth-reader";
import { pmtilesProtocol } from "./setup";
import { tilesUrl } from "./site";
import { loadTileImage } from "./tile-image";

// Same URL as the map's depth source, so the map and the reader share one archive and one header read.
const archive = new PMTiles(tilesUrl(window.location.origin, "depth.pmtiles"));
pmtilesProtocol.add(archive);

export const readBoudryDepth = createDepthReader((zoom, x, y) =>
  loadTileImage(archive, zoom, x, y),
);
