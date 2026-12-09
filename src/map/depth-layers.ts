import type { LayerSpecification, RasterDEMSourceSpecification } from "maplibre-gl";
import type { WaterBand } from "./map-palette";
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
const CLEAR = "rgba(255, 255, 255, 0)";

export function depthLayers(water: readonly WaterBand[]): LayerSpecification[] {
  const deepest = water[0]?.colour ?? CLEAR;
  return [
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
          deepest,
          ...water.flatMap(({ topM, colour }) => [topM, colour]),
          0,
          CLEAR,
          1,
          CLEAR,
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
}
