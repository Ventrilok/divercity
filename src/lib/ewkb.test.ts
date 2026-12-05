import { describe, expect, it } from "vitest";
import { ewktPoint, pointFromEwkb } from "./ewkb";

describe("pointFromEwkb", () => {
  it("reads the point of an EWKB answer", () => {
    const point = pointFromEwkb("0101000020E6100000522AE109BD7E1B402A8D98D9E7794740");
    expect(point?.lat).toBeCloseTo(46.952388, 6);
    expect(point?.lon).toBeCloseTo(6.873768, 6);
  });

  it("refuses what is not a WGS84 point", () => {
    const refused = [
      "",
      "zz",
      "0101000000522AE109BD7E1B402A8D98D9E7794740",
      "010100002008080000522AE109BD7E1B402A8D98D9E7794740",
      "0102000020E610000002000000" + "00".repeat(32),
    ];
    expect(refused.map(pointFromEwkb)).toEqual([null, null, null, null, null]);
  });
});

describe("ewktPoint", () => {
  it("writes a point as EWKT, longitude first", () => {
    expect(ewktPoint({ lat: 46.952388, lon: 6.873768 })).toBe(
      "SRID=4326;POINT(6.873768 46.952388)",
    );
  });
});
