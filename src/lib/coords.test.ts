import { describe, expect, it } from "vitest";
import { lv95ToWgs84, wgs84ToLv95 } from "./coords";

// Origin of the Swiss grid: the old observatory in Bern.
const BERN_LV95 = { e: 2_600_000, n: 1_200_000 };
const BERN_WGS84 = { lat: 46.951_08, lon: 7.438_64 };

// Boudry plage, the first site of the project.
const BOUDRY_LV95 = { e: 2_556_760, n: 1_199_900 };

describe("lv95ToWgs84", () => {
  it("maps the grid origin to the Bern observatory", () => {
    const { lat, lon } = lv95ToWgs84(BERN_LV95);
    expect(lat).toBeCloseTo(BERN_WGS84.lat, 4);
    expect(lon).toBeCloseTo(BERN_WGS84.lon, 4);
  });

  it("places Boudry plage on the north shore of Lake Neuchâtel", () => {
    const { lat, lon } = lv95ToWgs84(BOUDRY_LV95);
    expect(lat).toBeGreaterThan(46.94);
    expect(lat).toBeLessThan(46.96);
    expect(lon).toBeGreaterThan(6.86);
    expect(lon).toBeLessThan(6.88);
  });
});

describe("wgs84ToLv95", () => {
  it("maps the Bern observatory back to the grid origin within 1 m", () => {
    const { e, n } = wgs84ToLv95(BERN_WGS84);
    expect(Math.abs(e - BERN_LV95.e)).toBeLessThan(1);
    expect(Math.abs(n - BERN_LV95.n)).toBeLessThan(1);
  });

  it("round-trips a point at Boudry within 1 m", () => {
    const { e, n } = wgs84ToLv95(lv95ToWgs84(BOUDRY_LV95));
    expect(Math.abs(e - BOUDRY_LV95.e)).toBeLessThan(1);
    expect(Math.abs(n - BOUDRY_LV95.n)).toBeLessThan(1);
  });
});
