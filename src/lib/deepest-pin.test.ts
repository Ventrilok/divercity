import { describe, expect, it } from "vitest";
import { deepestPin } from "./deepest-pin";

const pin = (siteId: string, depthM: number | null) => ({ siteId, depthM });

describe("deepestPin", () => {
  it("finds none on a site without pins", () => {
    expect(deepestPin([pin("other", 30)], "s1")).toBeNull();
  });

  it("finds none when no pin of the site has a depth", () => {
    expect(deepestPin([pin("s1", null), pin("s1", null)], "s1")).toBeNull();
  });

  it("takes the deepest pin of the site, not of another", () => {
    const deepest = pin("s1", 24.5);
    const pins = [pin("s1", 12), deepest, pin("s1", null), pin("other", 40), pin("s1", 0)];
    expect(deepestPin(pins, "s1")).toBe(deepest);
  });

  it("keeps the first of two pins at the same depth", () => {
    const first = pin("s1", 18);
    expect(deepestPin([first, pin("s1", 18)], "s1")).toBe(first);
  });
});
