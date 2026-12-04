import type { LayerSpecification, StyleSpecification } from "maplibre-gl";
import { describe, expect, it } from "vitest";
import { mapStyle } from "./style";

function layerOf(style: StyleSpecification, id: string): LayerSpecification {
  const layer = style.layers.find((l) => l.id === id);
  if (!layer) throw new Error(`No layer ${id}`);
  return layer;
}

describe("mapStyle", () => {
  const style = mapStyle("https://example.test");

  it("shows the grey national map of swisstopo", () => {
    expect(style.sources.basemap).toEqual({
      type: "raster",
      tiles: [
        "https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-grau/default/current/3857/{z}/{x}/{y}.jpeg",
      ],
      tileSize: 256,
      maxzoom: 19,
      attribution: "Source : Office fédéral de topographie swisstopo",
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

  it("stacks the depth layers over the national map", () => {
    expect(style.layers.map((l) => l.id)).toEqual(["basemap", "depth-colours", "depth-shading"]);
  });
});
