import { describe, expect, it } from "vitest";
import { previewPlacement } from "./preview-placement";

const MAP = { left: 0, top: 0, right: 1000, bottom: 700 };
const CARD = { width: 300, height: 150 };
const dropAt = (x: number, y: number) => ({ left: x - 13, top: y - 34, right: x + 13, bottom: y });

describe("previewPlacement", () => {
  it("puts the card above a drop with room above it, centred on it", () => {
    expect(previewPlacement(dropAt(500, 400), CARD, MAP)).toEqual({ below: false, shiftPx: 0 });
  });

  it("puts the card below a drop too close to the map's top edge", () => {
    expect(previewPlacement(dropAt(500, 150), CARD, MAP).below).toBe(true);
  });

  it("slides the card right near the map's left edge, and left near its right edge", () => {
    expect(previewPlacement(dropAt(100, 400), CARD, MAP).shiftPx).toBe(58);
    expect(previewPlacement(dropAt(900, 400), CARD, MAP).shiftPx).toBe(-58);
  });

  it("keeps the arrow on the card at the very edge", () => {
    expect(previewPlacement(dropAt(5, 400), CARD, MAP).shiftPx).toBe(126);
  });
});
