import { describe, expect, it } from "vitest";
import { fr } from "../i18n/fr";
import { readMapPalette } from "./map-palette";
import { MAP_VIEWS, mapStyle } from "./style";
import type { LayerSpecification, StyleSpecification } from "maplibre-gl";

const ORIGIN = "https://example.test";
// Each colour reads as the name of its token, so the tests say which token goes where.
const PALETTE = readMapPalette((name) => name.replace("--", "token:"), "light");

function layerOf(style: StyleSpecification, id: string): LayerSpecification {
  const layer = style.layers.find((l) => l.id === id);
  if (!layer) throw new Error(`No layer ${id}`);
  return layer;
}

describe("mapStyle views", () => {
  it("shows SWISSIMAGE under isobaths in the photo colour in the aerial view", () => {
    const aerial = mapStyle("aerial", ORIGIN, PALETTE);
    expect(aerial.sources.basemap).toMatchObject({
      tiles: [
        "https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg",
      ],
      maxzoom: 20,
    });
    expect(aerial.layers.map((l) => l.id)).toEqual(["basemap", "isobaths", "isobath-labels"]);
    expect(layerOf(aerial, "isobaths")).toMatchObject({
      paint: { "line-color": "token:isobath-photo" },
    });
    expect(Object.keys(aerial.sources)).toEqual(["basemap", "isobaths"]);
  });

  it("declares the last zoom the depth and isobath tiles really have", () => {
    const sources = mapStyle("bathymetry", ORIGIN, PALETTE).sources;
    expect(sources.depth).toMatchObject({ maxzoom: 16 });
    expect(sources.isobaths).toMatchObject({ maxzoom: 16 });
  });

  it("keeps the depth source and layers in the bathymetry view only", () => {
    const bathymetry = mapStyle("bathymetry", ORIGIN, PALETTE);
    expect(Object.keys(bathymetry.sources)).toEqual(["basemap", "depth", "isobaths"]);
    expect(bathymetry.layers.map((l) => l.id)).toEqual(
      expect.arrayContaining(["depth-colours", "depth-shading"]),
    );
  });

  it("shows the colour national map under isobaths in the national colours, light in both themes", () => {
    const national = mapStyle("national", ORIGIN, PALETTE);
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
    expect(layerOf(national, "isobaths")).toMatchObject({
      paint: { "line-color": "token:isobath-national" },
    });
    expect(layerOf(national, "isobath-labels")).toMatchObject({
      paint: {
        "text-color": "token:isobath-national",
        "text-halo-color": "token:isobath-national-halo",
      },
    });
    expect(Object.keys(national.sources)).toEqual(["basemap", "isobaths"]);
    expect(national.layers.map((l) => l.id)).toEqual(["basemap", "isobaths", "isobath-labels"]);
  });

  it.each(MAP_VIEWS)("credits swisstopo and keeps the labelled isobaths in the %s view", (view) => {
    const style = mapStyle(view, ORIGIN, PALETTE);
    expect(style.sources.basemap).toMatchObject({
      attribution: fr.attribution,
    });
    expect(style.layers.map((l) => l.id)).toEqual(
      expect.arrayContaining(["isobaths", "isobath-labels"]),
    );
  });
});
