import { describe, expect, it } from "vitest";
import tokensCss from "../theme/tokens.css?raw";
import { readMapPalette } from "./map-palette";

/** The custom properties a block of the token sheet declares, by name. */
function declared(block: string): Map<string, string> {
  return new Map(
    [...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name = "", value = ""]) => [
      name,
      value,
    ]),
  );
}

const [lightBlock = "", darkBlock = ""] = tokensCss.split('[data-theme="dark"]');

describe("readMapPalette", () => {
  it.each([
    ["light", lightBlock],
    ["dark", darkBlock],
  ])("finds every map colour in the %s theme", (_theme, block) => {
    const tokens = declared(block);
    const missing: string[] = [];
    readMapPalette((name) => tokens.get(name) ?? (missing.push(name), ""), "light");
    expect(missing).toEqual([]);
  });

  it("spreads the nine blues from 0 to 60 m, deepest first", () => {
    const palette = readMapPalette((name) => name, "light");
    expect(palette.water).toEqual([
      { topM: -60, colour: "--water-9" },
      { topM: -50, colour: "--water-8" },
      { topM: -40, colour: "--water-7" },
      { topM: -30, colour: "--water-6" },
      { topM: -20, colour: "--water-5" },
      { topM: -15, colour: "--water-4" },
      { topM: -10, colour: "--water-3" },
      { topM: -5, colour: "--water-2" },
      { topM: -0.1, colour: "--water-1" },
    ]);
  });
});
