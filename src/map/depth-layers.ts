import type { LayerSpecification, RasterDEMSourceSpecification } from "maplibre-gl";
import { tilesUrl } from "./site";

export function depthSource(origin: string): RasterDEMSourceSpecification {
  return {
    type: "raster-dem",
    url: `pmtiles://${tilesUrl(origin, "depth.pmtiles")}`,
    encoding: "mapbox",
    tileSize: 512,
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
        "#0b2545",
        -60,
        "#13406b",
        -40,
        "#1b5a8c",
        -30,
        "#2a73a8",
        -20,
        "#3f8fc2",
        -10,
        "#64afd6",
        -5,
        "#8fcbe6",
        -2,
        "#b9e2f1",
        -0.1,
        "#dff2f9",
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
