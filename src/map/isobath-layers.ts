import type { LayerSpecification, VectorSourceSpecification } from "maplibre-gl";
import type { MapPalette } from "./map-palette";
import { TILES_MAX_ZOOM, tilesUrl } from "./site";

export function isobathSource(origin: string): VectorSourceSpecification {
  return {
    type: "vector",
    url: `pmtiles://${tilesUrl(origin, "isobaths.pmtiles")}`,
    maxzoom: TILES_MAX_ZOOM,
  };
}

export function isobathLayers(lineColor: string, palette: MapPalette): LayerSpecification[] {
  return [
    {
      id: "isobaths",
      type: "line",
      source: "isobaths",
      "source-layer": "isobaths",
      paint: {
        "line-color": lineColor,
        "line-opacity": 0.8,
        "line-width": ["match", ["get", "rank"], 10, 1.6, 5, 1, 0.5],
      },
    },
    {
      id: "isobath-labels",
      type: "symbol",
      source: "isobaths",
      "source-layer": "isobaths",
      filter: [">=", ["get", "rank"], 5],
      layout: {
        "symbol-placement": "line",
        "text-field": ["concat", ["to-string", ["get", "depth"]], " m"],
        "text-font": ["NotoSans-Regular"],
        "text-size": 12,
      },
      paint: {
        "text-color": palette.isobath,
        "text-halo-color": palette.surface,
        "text-halo-width": 1.5,
      },
    },
  ];
}
