import type { LayerSpecification, StyleSpecification } from "maplibre-gl";
import { describe, expect, it } from "vitest";
import { fr } from "../i18n/fr";
import { isobathLayers, isobathLook } from "./isobath-layers";
import { readMapPalette } from "./map-palette";
import { mapStyle } from "./style";

const ORIGIN = "https://example.test";
// Each colour reads as the name of its token, so the tests say which token goes where.
const PALETTE = readMapPalette((name) => name.replace("--", "token:"), "light");

function layerOf(style: StyleSpecification, id: string): LayerSpecification {
  const layer = style.layers.find((l) => l.id === id);
  if (!layer) throw new Error(`No layer ${id}`);
  return layer;
}

describe("mapStyle", () => {
  const style = mapStyle("bathymetry", ORIGIN, PALETTE);

  it("shows the grey national map of swisstopo", () => {
    expect(style.sources.basemap).toEqual({
      type: "raster",
      tiles: [
        "https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-grau/default/current/3857/{z}/{x}/{y}.jpeg",
      ],
      tileSize: 256,
      maxzoom: 19,
      attribution: fr.attribution,
    });
  });

  it("draws the national map at 60 % opacity", () => {
    expect(layerOf(style, "basemap")).toEqual({
      id: "basemap",
      type: "raster",
      source: "basemap",
      paint: { "raster-opacity": 0.6 },
    });
  });

  it("reads depths from the depth file", () => {
    expect(style.sources.depth).toEqual({
      type: "raster-dem",
      url: "pmtiles://https://example.test/tiles/boudry/depth.pmtiles",
      encoding: "mapbox",
      tileSize: 512,
      maxzoom: 16,
    });
  });

  it("colours the lake in the nine blues from 0 to 60 m, land and places without depth left clear", () => {
    expect(layerOf(style, "depth-colours")).toEqual({
      id: "depth-colours",
      type: "color-relief",
      source: "depth",
      paint: {
        "color-relief-color": [
          "interpolate",
          ["linear"],
          ["elevation"],
          -130,
          "token:water-9",
          -60,
          "token:water-9",
          -50,
          "token:water-8",
          -40,
          "token:water-7",
          -30,
          "token:water-6",
          -20,
          "token:water-5",
          -15,
          "token:water-4",
          -10,
          "token:water-3",
          -5,
          "token:water-2",
          -0.1,
          "token:water-1",
          0,
          "rgba(255, 255, 255, 0)",
          1,
          "rgba(255, 255, 255, 0)",
        ],
      },
    });
  });

  it("shades the relief of the lake bed", () => {
    expect(layerOf(style, "depth-shading")).toEqual({
      id: "depth-shading",
      type: "hillshade",
      source: "depth",
      paint: { "hillshade-exaggeration": 0.5 },
    });
  });

  it("draws isobaths from the isobath file", () => {
    expect(style.sources.isobaths).toEqual({
      type: "vector",
      maxzoom: 16,
      url: "pmtiles://https://example.test/tiles/boudry/isobaths.pmtiles",
    });
  });

  it("draws 10 m lines thicker than 5 m lines, and 5 m thicker than 1 m", () => {
    expect(layerOf(style, "isobaths")).toEqual({
      id: "isobaths",
      type: "line",
      source: "isobaths",
      "source-layer": "isobaths",
      paint: {
        "line-color": "token:isobath",
        "line-opacity": 0.8,
        "line-width": ["match", ["get", "rank"], 10, 1.6, 5, 1, 0.5],
      },
    });
  });

  it("labels the 5 m and 10 m isobaths with their depth", () => {
    expect(layerOf(style, "isobath-labels")).toEqual({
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
        "text-color": "token:isobath",
        "text-halo-color": "token:surface",
        "text-halo-width": 1.5,
      },
    });
  });

  it("serves label glyphs from the site itself", () => {
    expect(style.glyphs).toBe("https://example.test/fonts/{fontstack}/{range}.pbf");
  });

  it("stacks the isobaths and their labels over the depth layers", () => {
    expect(style.layers.map((l) => l.id)).toEqual([
      "basemap",
      "depth-colours",
      "depth-shading",
      "isobaths",
      "isobath-labels",
    ]);
  });

  it("keeps label text in the isobath colour on lines of another colour", () => {
    const [lines, labels] = isobathLayers(isobathLook("aerial", PALETTE));
    expect(lines?.paint).toMatchObject({ "line-color": "token:isobath-photo" });
    expect(labels?.paint).toEqual({
      "text-color": "token:isobath",
      "text-halo-color": "token:surface",
      "text-halo-width": 1.5,
    });
  });
});
