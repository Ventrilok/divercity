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
});
