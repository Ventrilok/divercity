import { describe, expect, it } from "vitest";
import { lv95ToWgs84 } from "./coords";
import { measureBetween } from "./measure";

const A = lv95ToWgs84({ e: 2_557_240, n: 1_201_120 });
const B = lv95ToWgs84({ e: 2_557_300, n: 1_201_200 });
const DEC_2026 = new Date(Date.UTC(2026, 11, 5));

describe("measureBetween", () => {
  it("measures the flat distance, the true bearing and the magnetic ones", () => {
    const { flatM, trueDeg, magneticDeg, returnDeg } = measureBetween(A, B, DEC_2026);
    expect(flatM).toBeCloseTo(99.999, 2);
    // The grid's 36.87°, and the 0.4° between the grid and the true north at Boudry.
    expect(trueDeg).toBeCloseTo(36.47, 1);
    expect(Math.round(magneticDeg ?? -1)).toBe(33);
    expect(Math.round(returnDeg ?? -1)).toBe(213);
  });

  it("gives no bearing under one metre", () => {
    expect(measureBetween(A, A, DEC_2026)).toEqual({
      flatM: 0,
      trueDeg: null,
      magneticDeg: null,
      returnDeg: null,
    });
    const near = { lat: A.lat + 0.000004, lon: A.lon };
    expect(measureBetween(A, near, DEC_2026).magneticDeg).toBeNull();
  });
});
