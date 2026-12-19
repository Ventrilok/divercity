import { describe, expect, it } from "vitest";
import { lv95ToWgs84 } from "./coords";
import { bearingDeg, boundsAround, distanceM } from "./geodesy";

const A = lv95ToWgs84({ e: 2_557_240, n: 1_201_120 });
const B = lv95ToWgs84({ e: 2_557_300, n: 1_201_200 });
const P = lv95ToWgs84({ e: 2_556_700, n: 1_199_300 });
const Q = lv95ToWgs84({ e: 2_557_000, n: 1_199_300 });
const S1 = lv95ToWgs84({ e: 2_557_000, n: 1_199_500 });
const S2 = lv95ToWgs84({ e: 2_557_400, n: 1_199_800 });

describe("geodesy", () => {
  it("matches swisstopo's 500 m between two LV95 points", () => {
    expect(distanceM(S1, S2)).toBeCloseTo(499.995, 2);
    expect(bearingDeg(S1, S2)).toBeCloseTo(52.718, 2);
  });

  it("matches the ellipsoid on the measure test pairs", () => {
    expect(distanceM(A, B)).toBeCloseTo(99.999, 2);
    expect(bearingDeg(A, B)).toBeCloseTo(36.46, 2);
    expect(distanceM(P, Q)).toBeCloseTo(299.997, 2);
    expect(bearingDeg(P, Q)).toBeCloseTo(89.585, 2);
  });

  it("gives the opposite bearing on the way back", () => {
    expect(bearingDeg(B, A)).toBeCloseTo((bearingDeg(A, B) + 180) % 360, 2);
  });

  it("writes north as 0 and west as 270", () => {
    expect(bearingDeg({ lat: 46.95, lon: 6.87 }, { lat: 46.96, lon: 6.87 })).toBe(0);
    expect(bearingDeg({ lat: 46.95, lon: 6.88 }, { lat: 46.95, lon: 6.87 })).toBeCloseTo(270, 6);
  });

  it("bounds the square that reaches a distance on each side of a point", () => {
    const { west, south, east, north } = boundsAround(S1, 1000);
    const sides = [
      { lat: S1.lat, lon: west },
      { lat: S1.lat, lon: east },
      { lat: south, lon: S1.lon },
      { lat: north, lon: S1.lon },
    ];
    for (const side of sides) expect(distanceM(S1, side)).toBeCloseTo(1000, 0);
    expect(west).toBeLessThan(east);
    expect(south).toBeLessThan(north);
  });
});
