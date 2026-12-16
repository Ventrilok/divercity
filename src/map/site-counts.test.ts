import { describe, expect, it } from "vitest";
import { pinCountsBySite } from "./site-counts";

describe("pinCountsBySite", () => {
  it("counts the shown pins of each site", () => {
    const counts = pinCountsBySite([{ siteId: "a" }, { siteId: "b" }, { siteId: "a" }]);
    expect(counts.get("a")).toBe(2);
    expect(counts.get("b")).toBe(1);
  });

  it("leaves out a site with no pin shown", () => {
    expect(pinCountsBySite([{ siteId: "a" }]).has("b")).toBe(false);
  });
});
