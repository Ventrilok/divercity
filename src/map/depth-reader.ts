import type { Wgs84 } from "../lib/coords";
import { depthFromHeight, heightFromTerrainRgb } from "../lib/terrain-rgb";
import { tilePixelAt } from "../lib/web-mercator";

export type TileImage = Pick<ImageData, "data" | "width">;
export type TileLoader = (zoom: number, x: number, y: number) => Promise<TileImage | null>;

const ZOOM = 16;
const TILE_SIZE_PX = 512;

export function createDepthReader(loadTile: TileLoader): (point: Wgs84) => Promise<number | null> {
  const tiles = new Map<string, Promise<TileImage | null>>();

  // A failed load is cached as a missing tile: it stays without depth until the page reloads,
  // instead of triggering a new request at every mouse move.
  function tileAt(x: number, y: number): Promise<TileImage | null> {
    const key = `${ZOOM}/${x}/${y}`;
    let tile = tiles.get(key);
    if (tile === undefined) {
      tile = loadTile(ZOOM, x, y).catch(() => null);
      tiles.set(key, tile);
    }
    return tile;
  }

  return async (point) => {
    const { tileX, tileY, pixelX, pixelY } = tilePixelAt(point, ZOOM, TILE_SIZE_PX);
    const tile = await tileAt(tileX, tileY);
    if (tile === null) return null;
    const index = (pixelY * tile.width + pixelX) * 4;
    const [red, green, blue] = [tile.data[index], tile.data[index + 1], tile.data[index + 2]];
    if (red === undefined || green === undefined || blue === undefined) return null;
    return depthFromHeight(heightFromTerrainRgb(red, green, blue));
  };
}
