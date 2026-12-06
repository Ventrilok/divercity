import type { LayerSpecification, RasterDEMSourceSpecification } from "maplibre-gl";
import { TILES_MAX_ZOOM, tilesUrl } from "./site";

export function depthSource(origin: string): RasterDEMSourceSpecification {
  return {
    type: "raster-dem",
    url: `pmtiles://${tilesUrl(origin, "depth.pmtiles")}`,
    encoding: "mapbox",
    tileSize: 512,
    maxzoom: TILES_MAX_ZOOM,
  };
}

// The transparent stop at +1 m is needed: a last stop at 0 m gives pixels at 0 the deepest colour
// (observed on the prototype).
export const DEPTH_LAYERS: LayerSpecification[] = [
  {
    id: "depth-colours",
    type: "color-relief",
    source: "depth",
    paint: {
      "color-relief-color": [
        "interpolate",
        ["linear"],
        ["elevation"],
        -130,
        "#37719A",
        -60,
        "#37719A",
        -50,
        "#4480A8",
        -40,
        "#538FB5",
        -30,
        "#629DC0",
        -20,
        "#74ABCB",
        -15,
        "#88BAD5",
        -10,
        "#9DC8DE",
        -5,
        "#B3D5E6",
        -0.1,
        "#C6E0EC",
        0,
        "rgba(255, 255, 255, 0)",
        1,
        "rgba(255, 255, 255, 0)",
      ],
    },
  },
  {
    id: "depth-shading",
    type: "hillshade",
    source: "depth",
    paint: { "hillshade-exaggeration": 0.5 },
  },
];
