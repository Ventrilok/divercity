import { describe, expect, it } from "vitest";
import { lengthCheck, matchCheck } from "./password-check";

describe("lengthCheck", () => {
  it("waits while the diver types, then flags a short password once the field is left", () => {
    expect(lengthCheck("1234567", false)).toBe("pending");
    expect(lengthCheck("1234567", true)).toBe("unmet");
  });

  it("is met from the 8th character", () => {
    expect(lengthCheck("12345678", false)).toBe("met");
  });

  it("flags nothing in an empty field", () => {
    expect(lengthCheck("", true)).toBe("pending");
  });
});

describe("matchCheck", () => {
  it("waits while the diver types, then flags a difference once the field is left", () => {
    expect(matchCheck("12345678", "1234", false)).toBe("pending");
    expect(matchCheck("12345678", "1234", true)).toBe("unmet");
  });

  it("is met as soon as both are identical", () => {
    expect(matchCheck("12345678", "12345678", false)).toBe("met");
  });

  it("flags nothing while the second field is empty", () => {
    expect(matchCheck("12345678", "", true)).toBe("pending");
  });
});
