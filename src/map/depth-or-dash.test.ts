import { describe, expect, it } from "vitest";
import { formatDepthM } from "../lib/format";
import { depthOrDash } from "./depth-or-dash";

describe("depthOrDash", () => {
  it("shows a dash when there is no depth", () => {
    expect(depthOrDash(null)).toBe("—");
  });

  it("shows the formatted depth, zero included", () => {
    expect(depthOrDash(12.4)).toBe(formatDepthM(12.4));
    expect(depthOrDash(0)).toBe(formatDepthM(0));
  });
});
