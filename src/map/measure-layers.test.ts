import { describe, expect, it } from "vitest";
import { MEASURE_CASING_PAINT, MEASURE_LINE_PAINT } from "./measure-layers";

describe("measure line paint", () => {
  it("draws a dashed accent line", () => {
    expect(MEASURE_LINE_PAINT["line-color"]).toBe("#FF7A1A");
    expect(MEASURE_LINE_PAINT["line-dasharray"]).toEqual([2, 1.5]);
  });

  it("keeps a white casing wider than the line", () => {
    expect(MEASURE_CASING_PAINT["line-color"]).toBe("#ffffff");
    expect(MEASURE_CASING_PAINT["line-width"]).toBeGreaterThan(
      MEASURE_LINE_PAINT["line-width"] as number,
    );
  });
});
