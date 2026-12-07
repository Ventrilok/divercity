import { describe, expect, it } from "vitest";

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
