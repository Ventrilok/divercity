import type {
  LayerSpecification,
  RasterSourceSpecification,
  StyleSpecification,
} from "maplibre-gl";
import { swisstopoSource } from "./basemaps";
import { DEPTH_LAYERS, depthSource } from "./depth-layers";
import { DARK_ISOBATH, LIGHT_ISOBATH, isobathLayers, isobathSource } from "./isobath-layers";

export type MapViewName = "bathymetry" | "aerial" | "national";
export const MAP_VIEWS: readonly MapViewName[] = ["bathymetry", "aerial", "national"];

function basemapFor(view: MapViewName): RasterSourceSpecification {
  if (view === "aerial") return swisstopoSource("ch.swisstopo.swissimage", 20);
  if (view === "national") return swisstopoSource("ch.swisstopo.pixelkarte-farbe", 19);
  return swisstopoSource("ch.swisstopo.pixelkarte-grau", 19);
}

function layersFor(view: MapViewName): LayerSpecification[] {
  if (view === "aerial") {
    return [{ id: "basemap", type: "raster", source: "basemap" }, ...isobathLayers(LIGHT_ISOBATH)];
  }
  if (view === "national") {
    return [{ id: "basemap", type: "raster", source: "basemap" }, ...isobathLayers(DARK_ISOBATH)];
  }
  return [
    { id: "basemap", type: "raster", source: "basemap", paint: { "raster-opacity": 0.6 } },
    ...DEPTH_LAYERS,
    ...isobathLayers(DARK_ISOBATH),
  ];
}

export function mapStyle(view: MapViewName, origin: string): StyleSpecification {
  return {
    version: 8,
    glyphs: `${origin}/fonts/{fontstack}/{range}.pbf`,
    sources: {
      basemap: basemapFor(view),
      ...(view === "bathymetry" && { depth: depthSource(origin) }),
      isobaths: isobathSource(origin),
    },
    layers: layersFor(view),
  };
}
