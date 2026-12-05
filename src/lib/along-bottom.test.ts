import { describe, expect, it } from "vitest";
import { alongBottomM, samplePoints } from "./along-bottom";
import { lv95ToWgs84 } from "./coords";
import { distanceM } from "./geodesy";

const A = lv95ToWgs84({ e: 2_557_240, n: 1_201_120 });
const B = lv95ToWgs84({ e: 2_557_300, n: 1_201_200 });
const S1 = lv95ToWgs84({ e: 2_557_000, n: 1_199_500 });

describe("samplePoints", () => {
  it("samples about every metre, both ends included", () => {
    const points = samplePoints(A, B);
    expect(points).toHaveLength(101);
    expect(points[0]).toEqual(A);
    expect(points.at(-1)).toEqual(B);
  });

  it("never takes more than 2 001 points", () => {
    expect(samplePoints(S1, { lat: S1.lat + 0.05, lon: S1.lon })).toHaveLength(2001);
  });

  it("keeps two points for a single spot", () => {
    expect(samplePoints(A, A)).toHaveLength(2);
  });
});

describe("alongBottomM", () => {
  it("equals the flat distance over a flat bottom", () => {
    const points = samplePoints(A, B);
    expect(
      alongBottomM(
        points,
        points.map(() => 10),
      ),
    ).toBeCloseTo(distanceM(A, B), 6);
  });

  it("follows a regular slope", () => {
    const points = samplePoints(A, B);
    const depths = points.map((_, index) => (100 * index) / (points.length - 1));
    expect(alongBottomM(points, depths)).toBeCloseTo(Math.hypot(distanceM(A, B), 100), 2);
  });

  it("is unknown as soon as one point has no depth", () => {
    const points = samplePoints(A, B);
    const depths = points.map((_, index) => (index === 50 ? null : 10));
    expect(alongBottomM(points, depths)).toBeNull();
  });
});
