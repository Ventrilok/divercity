import { describe, expect, it } from "vitest";
import { fr } from "../i18n/fr";
import { readMapPalette } from "./map-palette";
import { LAYERS } from "../lib/map-link";
import { mapStyle } from "./style";
import type { LayerSpecification, StyleSpecification } from "maplibre-gl";

const ORIGIN = "https://example.test";
// Each colour reads as the name of its token, so the tests say which token goes where.
const LAKES = [{ id: "neuchatel", name: "Lac de Neuchâtel", tilesUrl: "/tiles/neuchatel" }];
const PALETTE = readMapPalette((name) => name.replace("--", "token:"), "light");

function layerOf(style: StyleSpecification, id: string): LayerSpecification {
  const layer = style.layers.find((l) => l.id === id);
  if (!layer) throw new Error(`No layer ${id}`);
  return layer;
}

describe("mapStyle views", () => {
  it("offers the national map first, then the bathymetry and the aerial photo", () => {
    expect(LAYERS).toEqual(["national", "bathymetry", "aerial"]);
  });

  it("shows SWISSIMAGE under isobaths in the photo colour in the aerial view", () => {
    const aerial = mapStyle("aerial", ORIGIN, PALETTE, LAKES);
    expect(aerial.sources.basemap).toMatchObject({
      tiles: [
        "https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg",
      ],
      maxzoom: 20,
    });
    expect(aerial.layers.map((l) => l.id)).toEqual([
      "basemap",
      "isobaths-neuchatel",
      "isobath-labels-neuchatel",
    ]);
    expect(layerOf(aerial, "isobaths-neuchatel")).toMatchObject({
      paint: { "line-color": "token:isobath-photo" },
    });
    expect(Object.keys(aerial.sources)).toEqual(["basemap", "isobaths-neuchatel"]);
  });

  it("declares the last zoom the depth and isobath tiles really have", () => {
    const sources = mapStyle("bathymetry", ORIGIN, PALETTE, LAKES).sources;
    expect(sources["depth-neuchatel"]).toMatchObject({ maxzoom: 16 });
    expect(sources["isobaths-neuchatel"]).toMatchObject({ maxzoom: 16 });
  });

  it("keeps the depth source and layers in the bathymetry view only", () => {
    const bathymetry = mapStyle("bathymetry", ORIGIN, PALETTE, LAKES);
    expect(Object.keys(bathymetry.sources)).toEqual([
      "basemap",
      "depth-neuchatel",
      "isobaths-neuchatel",
    ]);
    expect(bathymetry.layers.map((l) => l.id)).toEqual(
      expect.arrayContaining(["depth-colours-neuchatel", "depth-shading-neuchatel"]),
    );
  });

  it("shows the colour national map under isobaths in the national colours, light in both themes", () => {
    const national = mapStyle("national", ORIGIN, PALETTE, LAKES);
    expect(national.sources.basemap).toMatchObject({
      tiles: [
        "https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/{z}/{x}/{y}.jpeg",
      ],
      maxzoom: 19,
    });
    expect(layerOf(national, "basemap")).toEqual({
      id: "basemap",
      type: "raster",
      source: "basemap",
    });
    expect(layerOf(national, "isobaths-neuchatel")).toMatchObject({
      paint: { "line-color": "token:isobath-national" },
    });
    expect(layerOf(national, "isobath-labels-neuchatel")).toMatchObject({
      paint: {
        "text-color": "token:isobath-national",
        "text-halo-color": "token:isobath-national-halo",
      },
    });
    expect(Object.keys(national.sources)).toEqual(["basemap", "isobaths-neuchatel"]);
    expect(national.layers.map((l) => l.id)).toEqual([
      "basemap",
      "isobaths-neuchatel",
      "isobath-labels-neuchatel",
    ]);
  });

  it.each(LAYERS)("credits swisstopo and keeps the labelled isobaths in the %s view", (view) => {
    const style = mapStyle(view, ORIGIN, PALETTE, LAKES);
    expect(style.sources.basemap).toMatchObject({
      attribution: fr.attribution,
    });
    expect(style.layers.map((l) => l.id)).toEqual(
      expect.arrayContaining(["isobaths-neuchatel", "isobath-labels-neuchatel"]),
    );
  });
});
