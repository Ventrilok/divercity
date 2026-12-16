import type { LayerSpecification, StyleSpecification } from "maplibre-gl";
import { describe, expect, it } from "vitest";
import { fr } from "../i18n/fr";
import { isobathLayers, isobathLook } from "./isobath-layers";
import { readMapPalette } from "./map-palette";
import { mapStyle } from "./style";

const ORIGIN = "https://example.test";
// Each colour reads as the name of its token, so the tests say which token goes where.
const NEUCHATEL = { id: "neuchatel", name: "Lac de Neuchâtel", tilesUrl: "/tiles/neuchatel" };
const JOUX = { id: "joux", name: "Lac de Joux", tilesUrl: "/tiles/joux" };
const PALETTE = readMapPalette((name) => name.replace("--", "token:"), "light");

function layerOf(style: StyleSpecification, id: string): LayerSpecification {
  const layer = style.layers.find((l) => l.id === id);
  if (!layer) throw new Error(`No layer ${id}`);
  return layer;
}

describe("mapStyle", () => {
  const style = mapStyle("bathymetry", ORIGIN, PALETTE, [NEUCHATEL]);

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
    expect(style.sources["depth-neuchatel"]).toEqual({
      type: "raster-dem",
      url: "pmtiles://https://example.test/tiles/neuchatel/depth.pmtiles",
      encoding: "mapbox",
      tileSize: 512,
      maxzoom: 16,
    });
  });

  it("colours the lake in the nine blues from 0 to 60 m, land and places without depth left clear", () => {
    expect(layerOf(style, "depth-colours-neuchatel")).toEqual({
      id: "depth-colours-neuchatel",
      type: "color-relief",
      source: "depth-neuchatel",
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
    expect(layerOf(style, "depth-shading-neuchatel")).toEqual({
      id: "depth-shading-neuchatel",
      type: "hillshade",
      source: "depth-neuchatel",
      paint: { "hillshade-exaggeration": 0.5 },
    });
  });

  it("draws isobaths from the isobath file", () => {
    expect(style.sources["isobaths-neuchatel"]).toEqual({
      type: "vector",
      maxzoom: 16,
      url: "pmtiles://https://example.test/tiles/neuchatel/isobaths.pmtiles",
    });
  });

  it("draws 10 m lines thicker than 5 m lines, and 5 m thicker than 1 m", () => {
    expect(layerOf(style, "isobaths-neuchatel")).toEqual({
      id: "isobaths-neuchatel",
      type: "line",
      source: "isobaths-neuchatel",
      "source-layer": "isobaths",
      paint: {
        "line-color": "token:isobath",
        "line-opacity": 0.8,
        "line-width": ["match", ["get", "rank"], 10, 1.6, 5, 1, 0.5],
      },
    });
  });

  it("labels the 5 m and 10 m isobaths with their depth", () => {
    expect(layerOf(style, "isobath-labels-neuchatel")).toEqual({
      id: "isobath-labels-neuchatel",
      type: "symbol",
      source: "isobaths-neuchatel",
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
      "depth-colours-neuchatel",
      "depth-shading-neuchatel",
      "isobaths-neuchatel",
      "isobath-labels-neuchatel",
    ]);
  });

  it("adds a pair of sources per lake and draws every depth layer before the first isobath layer", () => {
    const two = mapStyle("bathymetry", ORIGIN, PALETTE, [NEUCHATEL, JOUX]);
    expect(Object.keys(two.sources).sort()).toEqual([
      "basemap",
      "depth-joux",
      "depth-neuchatel",
      "isobaths-joux",
      "isobaths-neuchatel",
    ]);
    expect(two.sources["depth-joux"]).toMatchObject({
      url: "pmtiles://https://example.test/tiles/joux/depth.pmtiles",
    });
    expect(two.sources["isobaths-joux"]).toMatchObject({
      url: "pmtiles://https://example.test/tiles/joux/isobaths.pmtiles",
    });
    const ids = two.layers.map((l) => l.id);
    const lastDepth = Math.max(...ids.map((id, i) => (id.startsWith("depth-") ? i : -1)));
    expect(lastDepth).toBeLessThan(ids.findIndex((id) => id.startsWith("isobath")));
  });

  it("shows the basemap alone until the lakes are known", () => {
    const none = mapStyle("bathymetry", ORIGIN, PALETTE, []);
    expect(Object.keys(none.sources)).toEqual(["basemap"]);
    expect(none.layers.map((l) => l.id)).toEqual(["basemap"]);
  });

  it("keeps label text in the isobath colour on lines of another colour", () => {
    const [lines, labels] = isobathLayers(isobathLook("aerial", PALETTE), "neuchatel");
    expect(lines?.paint).toMatchObject({ "line-color": "token:isobath-photo" });
    expect(labels?.paint).toEqual({
      "text-color": "token:isobath",
      "text-halo-color": "token:surface",
      "text-halo-width": 1.5,
    });
  });
});
