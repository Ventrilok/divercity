import type { RasterSourceSpecification } from "maplibre-gl";
import { text } from "../i18n/text";

export function swisstopoSource(layer: string, maxzoom: number): RasterSourceSpecification {
  return {
    type: "raster",
    tiles: [`https://wmts.geo.admin.ch/1.0.0/${layer}/default/current/3857/{z}/{x}/{y}.jpeg`],
    tileSize: 256,
    maxzoom,
    attribution: text.attribution,
  };
}
