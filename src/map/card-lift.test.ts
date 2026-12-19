import { describe, expect, it } from "vitest";
import { footCardLiftPx } from "./card-lift";

describe("footCardLiftPx", () => {
  it("puts a place in the middle of what the short card leaves of a phone's map", () => {
    expect(footCardLiftPx(650)).toBe(107);
  });

  it("keeps the place below the filters on a short map", () => {
    expect(footCardLiftPx(190)).toBe(15);
    expect(footCardLiftPx(100)).toBe(0);
  });
});
