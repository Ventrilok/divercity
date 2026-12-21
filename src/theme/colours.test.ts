import { describe, expect, it } from "vitest";
import tokens from "./tokens.css?raw";

// Every stylesheet and module of the site, except the token sheet itself, the tests and the generated types.
const SOURCES = import.meta.glob<string>(
  ["../**/*.{css,ts,tsx}", "!./tokens.css", "!../**/*.test.ts", "!../data/database.types.ts"],
  { query: "?raw", import: "default", eager: true },
);

const HEX_COLOUR = /#[0-9a-f]{3,8}\b/gi;

describe("colours", () => {
  it("reads the stylesheets and modules", () => {
    expect(Object.keys(SOURCES).length).toBeGreaterThan(50);
  });

  it("come only from the token sheet, so both themes cover every one", () => {
    const strays = Object.entries(SOURCES).flatMap(([path, text]) =>
      [...text.matchAll(HEX_COLOUR)].map(([colour]) => `${path}: ${colour}`),
    );
    expect(strays).toEqual([]);
  });
});

// WCAG 2 relative luminance of a #rrggbb colour.
function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe("the edge of a form field", () => {
  const [light = "", dark = ""] = tokens.split('[data-theme="dark"] {');
  it.each([
    ["light", light],
    ["dark", dark],
  ])("stands out 3:1 from the surface in the %s theme", (_theme, sheet) => {
    const [edge, surface] = ["field-edge", "surface"].map((name) =>
      luminance(new RegExp(`--${name}: (#[0-9a-f]{6})`).exec(sheet)?.[1] ?? ""),
    );
    const [low, high] = [edge ?? NaN, surface ?? NaN].sort((a, b) => a - b);
    expect(((high ?? NaN) + 0.05) / ((low ?? NaN) + 0.05)).toBeGreaterThanOrEqual(3);
  });
});
