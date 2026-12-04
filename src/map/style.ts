import type { StyleSpecification } from "maplibre-gl";
import { swisstopoSource } from "./basemaps";

export function mapStyle(): StyleSpecification {
  return {
    version: 8,
    sources: { basemap: swisstopoSource("ch.swisstopo.pixelkarte-grau", 19) },
    layers: [
      { id: "basemap", type: "raster", source: "basemap", paint: { "raster-opacity": 0.6 } },
    ],
  };
}
