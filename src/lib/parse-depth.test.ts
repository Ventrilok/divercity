import { describe, expect, it } from "vitest";
import { parseDepthM } from "./parse-depth";

describe("parseDepthM", () => {
  it.each([
    ["12", 12],
    ["12,5", 12.5],
    ["12.5", 12.5],
    [" 12 ", 12],
    ["0,1", 0.1],
    ["400", 400],
  ])("reads « %s »", (text, depthM) => {
    expect(parseDepthM(text)).toBe(depthM);
  });

  it.each(["0", "0.06", "400.04", "400.1", "abc", "-3", "12 m", "1e2", "1,2,3"])(
    "refuses « %s »",
    (text) => {
      expect(parseDepthM(text)).toBe("invalid");
    },
  );

  it("finds nothing in an empty text", () => {
    expect(parseDepthM("")).toBeNull();
    expect(parseDepthM("  ")).toBeNull();
  });
});
