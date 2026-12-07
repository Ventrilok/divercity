import { describe, expect, it } from "vitest";
import { initials } from "./initials";

describe("initials", () => {
  it("takes the first letter of the first two parts", () => {
    expect(initials("lea.r")).toBe("LR");
    expect(initials("jean-luc martin")).toBe("JL");
    expect(initials("élise_b")).toBe("ÉB");
  });

  it("keeps a single letter for a single part", () => {
    expect(initials("marc")).toBe("M");
    expect(initials("42")).toBe("4");
  });

  it("shows the first character, whole, of a name without any letter", () => {
    expect(initials("🐟🐠")).toBe("🐟");
    expect(initials("👨‍👩‍👧 famille")).toBe("F");
    expect(initials("~~")).toBe("~");
  });

  it("shows nothing for an empty name", () => {
    expect(initials("")).toBe("");
    expect(initials("  ")).toBe("");
    expect(initials(null)).toBe("");
  });
});
