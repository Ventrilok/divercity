import { describe, expect, it } from "vitest";
import { boundsFromEwkb, ewktPoint, pointFromEwkb } from "./ewkb";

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

describe("boundsFromEwkb", () => {
  // `lakes.bounds` of the Rotsee, as the API returns it.
  const rotsee =
    "0103000020E610000001000000050000009D398FC09C962040576720CB258747401D84A730D5962040854669FB998A474072A469E40EAB20407873E31D908A4740A9B2EED8D3AA2040BCBEDCEE1B8747409D398FC09C962040576720CB25874740";

  it("reads the extent of a lake's polygon", () => {
    expect(boundsFromEwkb(rotsee)).toEqual({
      west: 8.294164674266364,
      south: 47.055539949212715,
      east: 8.334097993751332,
      north: 47.08282416000751,
    });
  });

  it("refuses what is not a whole WGS84 polygon", () => {
    const refused = [
      "",
      "zz",
      rotsee.slice(0, -2),
      rotsee.slice(0, 20),
      rotsee.replace("E6100000", "08080000"),
      // No ring at all.
      "0103000020E610000000000000",
      "0101000020E6100000522AE109BD7E1B402A8D98D9E7794740",
    ];
    expect(refused.map(boundsFromEwkb)).toEqual(refused.map(() => null));
  });
});

describe("ewktPoint", () => {
  it("writes a point as EWKT, longitude first", () => {
    expect(ewktPoint({ lat: 46.952388, lon: 6.873768 })).toBe(
      "SRID=4326;POINT(6.873768 46.952388)",
    );
  });
});
