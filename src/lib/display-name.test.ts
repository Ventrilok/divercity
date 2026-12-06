import { describe, expect, it } from "vitest";
import { displayNameProblem } from "./display-name";

describe("displayNameProblem", () => {
  it("refuses names outside 2 to 30 characters", () => {
    expect(displayNameProblem("M")).toBe("length");
    expect(displayNameProblem("a".repeat(31))).toBe("length");
  });

  it("counts characters, not code units", () => {
    expect(displayNameProblem("a".repeat(30))).toBeNull();
    expect(displayNameProblem("Zoé")).toBeNull();
    expect(displayNameProblem("🐟🐟")).toBeNull();
  });

  it("reserves names starting with divers-, whatever the capitals", () => {
    expect(displayNameProblem("Divers-12")).toBe("reserved");
    expect(displayNameProblem("divers-x")).toBe("reserved");
    expect(displayNameProblem("diverse")).toBeNull();
  });
});
