import type { StyleSpecification } from "maplibre-gl";
import { swisstopoSource } from "./basemaps";

// `origin` is not used yet: later tasks add layers served by the site itself, at absolute URLs.
export function mapStyle(origin: string): StyleSpecification {
  void origin;
  return {
    version: 8,
    sources: { basemap: swisstopoSource("ch.swisstopo.pixelkarte-grau", 19) },
    layers: [
      { id: "basemap", type: "raster", source: "basemap", paint: { "raster-opacity": 0.6 } },
    ],
  };
}
