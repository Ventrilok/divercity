import { describe, expect, it } from "vitest";
import { PIN_TYPES } from "./pin-types";
import { typeFilterSummary } from "./type-filter-summary";

describe("typeFilterSummary", () => {
  it("says « Tous » when every type shows", () => {
    expect(typeFilterSummary(new Set(PIN_TYPES))).toBe("Tous");
  });

  it("names the only type shown", () => {
    expect(typeFilterSummary(new Set(["wreck"]))).toBe("Épave");
  });

  it("counts the types shown, or says none is", () => {
    expect(typeFilterSummary(new Set(["wreck", "hazard"]))).toBe("2 types");
    expect(typeFilterSummary(new Set())).toBe("Aucun");
  });
});
