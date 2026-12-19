import { describe, expect, it } from "vitest";
import { unlessServed } from "./unless-served";

describe("a request to move the map", () => {
  const served = { key: 1 };

  it("goes once the map has served it", () => {
    expect(unlessServed(served, served)).toBeNull();
  });

  it("stays when it came after the one the map served", () => {
    const newer = { key: 2 };
    expect(unlessServed(newer, served)).toBe(newer);
  });

  it("stays when there was none yet as the map moved", () => {
    expect(unlessServed(served, null)).toBe(served);
  });
});
