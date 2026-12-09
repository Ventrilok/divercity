import type {
  LayerSpecification,
  RasterLayerSpecification,
  RasterSourceSpecification,
  StyleSpecification,
} from "maplibre-gl";
import { swisstopoSource } from "./basemaps";
import { depthLayers, depthSource } from "./depth-layers";
import { isobathLayers, isobathSource } from "./isobath-layers";
import type { MapPalette } from "./map-palette";

export type MapViewName = "bathymetry" | "aerial" | "national";
export const MAP_VIEWS: readonly MapViewName[] = ["bathymetry", "aerial", "national"];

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

function layersFor(view: MapViewName, palette: MapPalette): LayerSpecification[] {
  const basemap: LayerSpecification = { id: "basemap", type: "raster", source: "basemap" };
  if (view === "aerial") return [basemap, ...isobathLayers(palette.isobathOnPhoto, palette)];
  if (view === "national") return [basemap, ...isobathLayers(palette.isobath, palette)];
  return [
    { ...basemap, paint: bathymetryBasemapPaint(palette.scheme) },
    ...depthLayers(palette.water),
    ...isobathLayers(palette.isobath, palette),
  ];
}

export function mapStyle(
  view: MapViewName,
  origin: string,
  palette: MapPalette,
): StyleSpecification {
  return {
    version: 8,
    glyphs: `${origin}/fonts/{fontstack}/{range}.pbf`,
    sources: {
      basemap: basemapFor(view),
      ...(view === "bathymetry" && { depth: depthSource(origin) }),
      isobaths: isobathSource(origin),
    },
    layers: layersFor(view, palette),
  };
}
