import type { LayerSpecification, VectorSourceSpecification } from "maplibre-gl";
import { TILES_MAX_ZOOM, tilesUrl } from "./site";

export const DARK_ISOBATH = "#1F4E79";
export const LIGHT_ISOBATH = "#ffffff";

export function isobathSource(origin: string): VectorSourceSpecification {
  return {
    type: "vector",
    url: `pmtiles://${tilesUrl(origin, "isobaths.pmtiles")}`,
    maxzoom: TILES_MAX_ZOOM,
  };
}

export function isobathLayers(lineColor: string): LayerSpecification[] {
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
        "text-color": DARK_ISOBATH,
        "text-halo-color": LIGHT_ISOBATH,
        "text-halo-width": 1.5,
      },
    },
  ];
}
