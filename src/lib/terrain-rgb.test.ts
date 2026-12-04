import { describe, expect, it } from "vitest";
import { depthFromHeight, heightFromTerrainRgb } from "./terrain-rgb";

describe("heightFromTerrainRgb", () => {
  it("decodes the deepest Boudry reference pixel to −121.4 m", () => {
    expect(heightFromTerrainRgb(1, 129, 226)).toBe(-121.4);
  });

  it("decodes the plateau colour to −3.2 m", () => {
    expect(heightFromTerrainRgb(1, 134, 128)).toBe(-3.2);
  });

  it("decodes the no-depth colour to 0 m", () => {
    expect(heightFromTerrainRgb(1, 134, 160)).toBe(0);
  });
});

describe("depthFromHeight", () => {
  it("turns a height below the lake level into a depth", () => {
    expect(depthFromHeight(-121.4)).toBe(121.4);
  });

  it("gives no depth at 0 m", () => {
    expect(depthFromHeight(0)).toBeNull();
  });
});
