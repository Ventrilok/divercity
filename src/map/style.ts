import type { StyleSpecification } from "maplibre-gl";
import { swisstopoSource } from "./basemaps";
import { DEPTH_LAYERS, depthSource } from "./depth-layers";
import { DARK_ISOBATH, isobathLayers, isobathSource } from "./isobath-layers";

export function mapStyle(origin: string): StyleSpecification {
  return {
    version: 8,
    glyphs: `${origin}/fonts/{fontstack}/{range}.pbf`,
    sources: {
      basemap: swisstopoSource("ch.swisstopo.pixelkarte-grau", 19),
      depth: depthSource(origin),
      isobaths: isobathSource(origin),
    },
    layers: [
      { id: "basemap", type: "raster", source: "basemap", paint: { "raster-opacity": 0.6 } },
      ...DEPTH_LAYERS,
      ...isobathLayers(DARK_ISOBATH),
    ],
  };
}
