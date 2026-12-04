import { describe, expect, it } from "vitest";
import { formatDepthM, formatLv95 } from "./format";

describe("formatDepthM", () => {
  it("writes depths to the decimetre with a decimal comma", () => {
    expect(formatDepthM(121.4)).toBe("121,4 m");
    expect(formatDepthM(3)).toBe("3,0 m");
  });
});

describe("formatLv95", () => {
  it("writes LV95 coordinates to the metre with Swiss grouping", () => {
    expect(formatLv95({ e: 2557400.4, n: 1199699.6 })).toBe("2'557'400, 1'199'700");
  });
});
