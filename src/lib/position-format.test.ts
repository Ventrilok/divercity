import { describe, expect, it } from "vitest";
import { formatPosition } from "./position-format";

describe("formatPosition", () => {
  it("writes WGS 84 degrees to five decimals, latitude first", () => {
    expect(formatPosition({ lat: 46.539957, lon: 6.59242 })).toBe("46.53996, 6.59242");
  });
});
