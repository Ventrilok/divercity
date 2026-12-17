import { describe, expect, it } from "vitest";
import { distanceM } from "./geodesy";
import { parsePosition } from "./parse-position";
import { COORDINATE_FORMATS, coordinateFormatOf, formatPosition } from "./position-format";

// The issue's example, in Boudry.
const BOUDRY = { lat: 46.952389, lon: 6.873774 };
// swisstopo's worked example for its approximate formulas: 46° 2′ 38.87″ N, 8° 43′ 49.79″ E is
// E 2 699 999.76, N 1 099 999.97.
const SWISSTOPO = { lat: 46 + 2 / 60 + 38.87 / 3600, lon: 8 + 43 / 60 + 49.79 / 3600 };

describe("formatPosition", () => {
  it("writes WGS 84 degrees to five decimals, latitude first", () => {
    expect(formatPosition({ lat: 46.539957, lon: 6.59242 }, "wgs84")).toBe("46.53996, 6.59242");
    expect(formatPosition(BOUDRY, "wgs84")).toBe("46.95239, 6.87377");
  });

  it("writes degrees, minutes and seconds to a tenth of a second, with the hemispheres", () => {
    expect(formatPosition(BOUDRY, "dms")).toBe("46°57′08.6″N, 6°52′25.6″E");
  });

  it("carries rounded seconds over to the minutes", () => {
    expect(formatPosition({ lat: 46.99999, lon: 6.5 }, "dms")).toBe("47°00′00.0″N, 6°30′00.0″E");
  });

  it("writes LV95 metres to the centimetre, thousands parted by an apostrophe", () => {
    expect(formatPosition(SWISSTOPO, "lv95")).toBe("2'699'999.76, 1'099'999.97");
  });

  it("writes LV03 as LV95 less its offset", () => {
    expect(formatPosition(SWISSTOPO, "lv03")).toBe("699'999.76, 99'999.97");
  });

  it.each(COORDINATE_FORMATS)("writes %s in a way the position field reads back", (format) => {
    for (const point of [BOUDRY, SWISSTOPO]) {
      const read = parsePosition(formatPosition(point, format));
      if (!read) throw new Error(`Not read back: ${formatPosition(point, format)}`);
      expect(distanceM(read, point)).toBeLessThan(1);
    }
  });
});

describe("coordinateFormatOf", () => {
  it("keeps a known format", () => {
    expect(coordinateFormatOf("lv95")).toBe("lv95");
  });

  it.each([undefined, null, "", "utm", 3])("falls back to WGS 84 decimal for %s", (saved) => {
    expect(coordinateFormatOf(saved)).toBe("wgs84");
  });
});
