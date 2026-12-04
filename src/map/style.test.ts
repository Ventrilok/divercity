import { describe, expect, it } from "vitest";
import { mapStyle } from "./style";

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
    expect(style.layers).toEqual([
      { id: "basemap", type: "raster", source: "basemap", paint: { "raster-opacity": 0.6 } },
    ]);
  });
});
