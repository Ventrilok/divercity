import { describe, expect, it } from "vitest";
import { readMapPalette } from "./map-palette";
import { measureCasingPaint, measureLinePaint } from "./measure-layers";

const PALETTE = readMapPalette((name) => name.replace("--", "token:"), "light");

describe("measure line paint", () => {
  it("draws a dashed accent line", () => {
    expect(measureLinePaint(PALETTE)["line-color"]).toBe("token:accent");
    expect(measureLinePaint(PALETTE)["line-dasharray"]).toEqual([2, 1.5]);
  });

  it("keeps a casing in the surface colour, wider than the line", () => {
    const casing = measureCasingPaint(PALETTE);
    expect(casing["line-color"]).toBe("token:surface");
    expect(casing["line-width"]).toBeGreaterThan(measureLinePaint(PALETTE)["line-width"] as number);
  });
});
