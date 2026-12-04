import type { StyleSpecification } from "maplibre-gl";
import { swisstopoSource } from "./basemaps";
import { DEPTH_LAYERS, depthSource } from "./depth-layers";

export function mapStyle(origin: string): StyleSpecification {
  return {
    version: 8,
    sources: {
      basemap: swisstopoSource("ch.swisstopo.pixelkarte-grau", 19),
      depth: depthSource(origin),
    },
    layers: [
      { id: "basemap", type: "raster", source: "basemap", paint: { "raster-opacity": 0.6 } },
      ...DEPTH_LAYERS,
    ],
  };
}
