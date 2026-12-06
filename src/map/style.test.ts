import type { LayerSpecification, StyleSpecification } from "maplibre-gl";
import { describe, expect, it } from "vitest";
import { fr } from "../i18n/fr";
import { LIGHT_ISOBATH, isobathLayers } from "./isobath-layers";
import { MAP_VIEWS, mapStyle } from "./style";

const ORIGIN = "https://example.test";

function layerOf(style: StyleSpecification, id: string): LayerSpecification {
  const layer = style.layers.find((l) => l.id === id);
  if (!layer) throw new Error(`No layer ${id}`);
  return layer;
}

describe("mapStyle", () => {
  const style = mapStyle("bathymetry", ORIGIN);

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

  it("colours the lake in blues, land and places without depth left clear", () => {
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
        "line-color": "#1F4E79",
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
      paint: { "text-color": "#1F4E79", "text-halo-color": "#ffffff", "text-halo-width": 1.5 },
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

  it("keeps label text dark on white isobath lines", () => {
    const [lines, labels] = isobathLayers(LIGHT_ISOBATH);
    expect(lines?.paint).toMatchObject({ "line-color": "#ffffff" });
    expect(labels?.paint).toEqual({
      "text-color": "#1F4E79",
      "text-halo-color": "#ffffff",
      "text-halo-width": 1.5,
    });
  });
});

describe("mapStyle views", () => {
  it("shows SWISSIMAGE under white isobaths in the aerial view", () => {
    const aerial = mapStyle("aerial", ORIGIN);
    expect(aerial.sources.basemap).toMatchObject({
      tiles: [
        "https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg",
      ],
      maxzoom: 20,
    });
    expect(aerial.layers.map((l) => l.id)).toEqual(["basemap", "isobaths", "isobath-labels"]);
    expect(layerOf(aerial, "isobaths")).toMatchObject({ paint: { "line-color": "#ffffff" } });
    expect(Object.keys(aerial.sources)).toEqual(["basemap", "isobaths"]);
  });

  it("declares the last zoom the depth and isobath tiles really have", () => {
    const sources = mapStyle("bathymetry", ORIGIN).sources;
    expect(sources.depth).toMatchObject({ maxzoom: 16 });
    expect(sources.isobaths).toMatchObject({ maxzoom: 16 });
  });

  it("keeps the depth source and layers in the bathymetry view only", () => {
    const bathymetry = mapStyle("bathymetry", ORIGIN);
    expect(Object.keys(bathymetry.sources)).toEqual(["basemap", "depth", "isobaths"]);
    expect(bathymetry.layers.map((l) => l.id)).toEqual(
      expect.arrayContaining(["depth-colours", "depth-shading"]),
    );
  });

  it("shows the colour national map under dark isobaths in the national view", () => {
    const national = mapStyle("national", ORIGIN);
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
    expect(layerOf(national, "isobaths")).toMatchObject({ paint: { "line-color": "#1F4E79" } });
    expect(Object.keys(national.sources)).toEqual(["basemap", "isobaths"]);
    expect(national.layers.map((l) => l.id)).toEqual(["basemap", "isobaths", "isobath-labels"]);
  });

  it.each(MAP_VIEWS)("credits swisstopo and keeps the labelled isobaths in the %s view", (view) => {
    const style = mapStyle(view, ORIGIN);
    expect(style.sources.basemap).toMatchObject({
      attribution: fr.attribution,
    });
    expect(style.layers.map((l) => l.id)).toEqual(
      expect.arrayContaining(["isobaths", "isobath-labels"]),
    );
  });
});
