import type { Wgs84 } from "../lib/coords";
import type { DepthRead } from "../lib/depth-read";
import { depthFromHeight, heightFromTerrainRgb } from "../lib/terrain-rgb";
import { tilePixelAt } from "../lib/web-mercator";

export type TileImage = Pick<ImageData, "data" | "width">;
export type TileLoader = (zoom: number, x: number, y: number) => Promise<TileImage | null>;
type LoadedTile = TileImage | null | "failed";

const ZOOM = 16;
const TILE_SIZE_PX = 512;
export const FAILED_TILE_RETRY_MS = 5_000;

export function createDepthReader(
  loadTile: TileLoader,
  now: () => number = Date.now,
): (point: Wgs84) => Promise<DepthRead> {
  const tiles = new Map<string, Promise<LoadedTile>>();
  const failedAtMs = new Map<string, number>();

  // A failed load is cached as such for a few seconds, then requested again:
  // a flaky connection recovers without a page reload, and a mouse move does not trigger a request each time.
  function tileAt(x: number, y: number): Promise<LoadedTile> {
    const key = `${ZOOM}/${x}/${y}`;
    const failedAt = failedAtMs.get(key);
    if (failedAt !== undefined && now() - failedAt >= FAILED_TILE_RETRY_MS) {
      failedAtMs.delete(key);
      tiles.delete(key);
    }
    let tile = tiles.get(key);
    if (tile === undefined) {
      tile = loadTile(ZOOM, x, y).catch((): "failed" => {
        failedAtMs.set(key, now());
        return "failed";
      });
      tiles.set(key, tile);
    }
    return tile;
  }

  return async (point) => {
    const { tileX, tileY, pixelX, pixelY } = tilePixelAt(point, ZOOM, TILE_SIZE_PX);
    const tile = await tileAt(tileX, tileY);
    if (tile === null || tile === "failed") return tile;
    const index = (pixelY * tile.width + pixelX) * 4;
    const [red, green, blue] = [tile.data[index], tile.data[index + 1], tile.data[index + 2]];
    if (red === undefined || green === undefined || blue === undefined) return null;
    return depthFromHeight(heightFromTerrainRgb(red, green, blue));
  };
}
