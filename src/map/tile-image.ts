import type { PMTiles } from "pmtiles";
import type { TileImage } from "./depth-reader";

export async function loadTileImage(
  archive: PMTiles,
  zoom: number,
  x: number,
  y: number,
): Promise<TileImage | null> {
  const tile = await archive.getZxy(zoom, x, y);
  if (tile === undefined) return null;
  // Without these two options the browser may alter the colours, and therefore the depths.
  const bitmap = await createImageBitmap(new Blob([tile.data]), {
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (context === null) return null;
  context.drawImage(bitmap, 0, 0);
  return context.getImageData(0, 0, bitmap.width, bitmap.height);
}
