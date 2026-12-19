import { describe, expect, it } from "vitest";
import { cardLiftPx, footCardLiftPx } from "./card-lift";

describe("cardLiftPx", () => {
  it("leaves a tall map centred on the pin", () => {
    expect(cardLiftPx(1100)).toBe(0);
  });

  it("lifts the pin on a desktop map so the card fits under it", () => {
    expect(cardLiftPx(700)).toBe(140);
  });

  it("keeps the pin below the filters on a short map", () => {
    expect(cardLiftPx(300)).toBe(70);
  });

  it("never lowers the pin", () => {
    expect(cardLiftPx(100)).toBe(0);
  });
});

describe("footCardLiftPx", () => {
  it("puts a place in the middle of what the short card leaves of a phone's map", () => {
    expect(footCardLiftPx(650)).toBe(107);
  });

  it("keeps the place below the filters on a short map", () => {
    expect(footCardLiftPx(190)).toBe(15);
    expect(footCardLiftPx(100)).toBe(0);
  });
});
