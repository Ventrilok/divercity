// Web Mercator tile grid used by MapLibre and PMTiles: at a given zoom the world is
// 2^zoom tiles wide, counted from the antimeridian (x) and from the north pole (y).

import type { Wgs84 } from "./coords";

export interface TilePixel {
  tileX: number;
  tileY: number;
  pixelX: number;
  pixelY: number;
}

export function tilePixelAt(point: Wgs84, zoom: number, tileSizePx: number): TilePixel {
  const latRad = (point.lat * Math.PI) / 180;
  const tileCount = 2 ** zoom;
  const xTiles = ((point.lon + 180) / 360) * tileCount;
  const yTiles = ((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2) * tileCount;

  const tileX = Math.floor(xTiles);
  const tileY = Math.floor(yTiles);
  return {
    tileX,
    tileY,
    pixelX: Math.floor((xTiles - tileX) * tileSizePx),
    pixelY: Math.floor((yTiles - tileY) * tileSizePx),
  };
}
