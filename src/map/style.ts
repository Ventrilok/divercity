import type {
  LayerSpecification,
  RasterLayerSpecification,
  RasterSourceSpecification,
  StyleSpecification,
} from "maplibre-gl";
import { swisstopoSource } from "./basemaps";
import { depthLayers, depthSource } from "./depth-layers";
import type { LakeTiles } from "../lib/lake-tiles";
import { isobathLayers, isobathLook, isobathSource } from "./isobath-layers";
import type { MapPalette } from "./map-palette";

export type MapViewName = "bathymetry" | "aerial" | "national";
export const MAP_VIEWS: readonly MapViewName[] = ["national", "bathymetry", "aerial"];

function basemapFor(view: MapViewName): RasterSourceSpecification {
  if (view === "aerial") return swisstopoSource("ch.swisstopo.swissimage", 20);
  if (view === "national") return swisstopoSource("ch.swisstopo.pixelkarte-farbe", 19);
  return swisstopoSource("ch.swisstopo.pixelkarte-grau", 19);
}

type RasterPaint = NonNullable<RasterLayerSpecification["paint"]>;

// The grey map lies faint under the lake colours. In the dark theme it is drawn in negative (brightness
// bounds swapped), so the shore stays dark like the rest of the page.
function bathymetryBasemapPaint(scheme: MapPalette["scheme"]): RasterPaint {
  if (scheme === "light") return { "raster-opacity": 0.6 };
  return { "raster-opacity": 0.6, "raster-brightness-min": 0.85, "raster-brightness-max": 0.1 };
}

function layersFor(
  view: MapViewName,
  palette: MapPalette,
  lakes: readonly LakeTiles[],
): LayerSpecification[] {
  const basemap: LayerSpecification = { id: "basemap", type: "raster", source: "basemap" };
  const look = isobathLook(view, palette);
  // Every lake's colours go under every lake's lines, so a line is never hidden by a neighbouring lake.
  const isobaths = lakes.flatMap(({ id }) => isobathLayers(look, id));
  if (view !== "bathymetry") return [basemap, ...isobaths];
  return [
    { ...basemap, paint: bathymetryBasemapPaint(palette.scheme) },
    ...lakes.flatMap(({ id }) => depthLayers(palette.water, id)),
    ...isobaths,
  ];
}

/** The basemap, and a pair of sources per lake: nothing more is drawn until the lakes are known. */
export function mapStyle(
  view: MapViewName,
  origin: string,
  palette: MapPalette,
  lakes: readonly LakeTiles[],
): StyleSpecification {
  const depth = view === "bathymetry" ? lakes : [];
  return {
    version: 8,
    glyphs: `${origin}/fonts/{fontstack}/{range}.pbf`,
    sources: {
      basemap: basemapFor(view),
      ...Object.fromEntries(depth.map((lake) => [`depth-${lake.id}`, depthSource(origin, lake)])),
      ...Object.fromEntries(
        lakes.map((lake) => [`isobaths-${lake.id}`, isobathSource(origin, lake)]),
      ),
    },
    layers: layersFor(view, palette, lakes),
  };
}
