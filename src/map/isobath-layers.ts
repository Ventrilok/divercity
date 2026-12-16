import type { LayerSpecification, VectorSourceSpecification } from "maplibre-gl";
import type { MapPalette } from "./map-palette";
import type { LakeTiles } from "../lib/lake-tiles";
import { TILES_MAX_ZOOM, lakeFileUrl } from "./site";

export function isobathSource(origin: string, lake: LakeTiles): VectorSourceSpecification {
  return {
    type: "vector",
    url: `pmtiles://${lakeFileUrl(origin, lake, "isobaths.pmtiles")}`,
    maxzoom: TILES_MAX_ZOOM,
  };
}

/** The colours of the contours over one basemap: the line, the depth written along it and the halo behind it. */
export type IsobathLook = { line: string; label: string; halo: string };

export function isobathLook(
  view: "bathymetry" | "aerial" | "national",
  palette: MapPalette,
): IsobathLook {
  if (view === "national") {
    const { isobathNational, isobathNationalHalo } = palette;
    return { line: isobathNational, label: isobathNational, halo: isobathNationalHalo };
  }
  const line = view === "aerial" ? palette.isobathOnPhoto : palette.isobath;
  return { line, label: palette.isobath, halo: palette.surface };
}

export function isobathLayers(
  { line, label, halo }: IsobathLook,
  lakeId: string,
): LayerSpecification[] {
  return [
    {
      id: `isobaths-${lakeId}`,
      type: "line",
      source: `isobaths-${lakeId}`,
      "source-layer": "isobaths",
      paint: {
        "line-color": line,
        "line-opacity": 0.8,
        "line-width": ["match", ["get", "rank"], 10, 1.6, 5, 1, 0.5],
      },
    },
    {
      id: `isobath-labels-${lakeId}`,
      type: "symbol",
      source: `isobaths-${lakeId}`,
      "source-layer": "isobaths",
      filter: [">=", ["get", "rank"], 5],
      layout: {
        "symbol-placement": "line",
        "text-field": ["concat", ["to-string", ["get", "depth"]], " m"],
        "text-font": ["NotoSans-Regular"],
        "text-size": 12,
      },
      paint: {
        "text-color": label,
        "text-halo-color": halo,
        "text-halo-width": 1.5,
      },
    },
  ];
}
