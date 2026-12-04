import { describe, expect, it } from "vitest";
import { tilePixelAt } from "./web-mercator";

describe("tilePixelAt", () => {
  it("finds the deep Boudry point in its z16 tile", () => {
    expect(tilePixelAt({ lon: 6.879078, lat: 46.947017 }, 16, 512)).toEqual({
      tileX: 34020,
      tileY: 23064,
      pixelX: 152,
      pixelY: 443,
    });
  });

  it("finds the plateau point in its z16 tile", () => {
    expect(tilePixelAt({ lon: 6.872877, lat: 46.952168 }, 16, 512)).toEqual({
      tileX: 34019,
      tileY: 23063,
      pixelX: 86,
      pixelY: 251,
    });
  });

  it("finds the deep point at zoom 12", () => {
    expect(tilePixelAt({ lon: 6.879078, lat: 46.947017 }, 12, 512)).toEqual({
      tileX: 2126,
      tileY: 1441,
      pixelX: 137,
      pixelY: 283,
    });
  });

  it("puts longitude 0 and latitude 0 at the corner of z1 tile (1, 1)", () => {
    expect(tilePixelAt({ lon: 0, lat: 0 }, 1, 512)).toEqual({
      tileX: 1,
      tileY: 1,
      pixelX: 0,
      pixelY: 0,
    });
  });
});
