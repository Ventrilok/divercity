import { describe, expect, it } from "vitest";
import { lv95ToWgs84 } from "./coords";
import { pinsOutOfReach, sitesInReach } from "./nearest-sites";

const from = lv95ToWgs84({ e: 2_557_000, n: 1_199_000 });
const site = (name: string, e: number, n: number) => ({ name, entry: lv95ToWgs84({ e, n }) });

describe("sitesInReach", () => {
  it("puts the nearest site first", () => {
    const far = site("Auvernier", 2_557_000, 1_199_900);
    const near = site("Zèbre", 2_557_300, 1_199_000);
    const middle = site("Boudry plage", 2_556_400, 1_199_000);
    expect(sitesInReach([far, near, middle], from)).toEqual([near, middle, far]);
  });

  it("sorts sites at the same distance by name, accents aside", () => {
    const beta = site("Bêta", 2_557_500, 1_199_000);
    const alpha = site("Alpha", 2_557_500, 1_199_000);
    expect(sitesInReach([beta, alpha], from)).toEqual([alpha, beta]);
  });

  it("leaves out the sites whose entry is more than 1 km away", () => {
    // LV95 metres are ground metres to within a few centimetres per kilometre here.
    const inside = site("Dedans", 2_557_000, 1_199_999);
    const outside = site("Dehors", 2_557_000, 1_200_001);
    expect(sitesInReach([outside, inside], from)).toEqual([inside]);
    expect(sitesInReach([outside], from)).toEqual([]);
  });
});

describe("pinsOutOfReach", () => {
  const pin = (siteId: string, e: number, n: number) => ({ siteId, point: lv95ToWgs84({ e, n }) });
  const pins = [
    pin("s1", 2_557_000, 1_199_400),
    pin("s1", 2_557_000, 1_198_400),
    pin("s1", 2_557_000, 1_200_100),
    pin("s2", 2_557_000, 1_201_000),
  ];

  it("counts the site's pins more than 1 km from the entry", () => {
    expect(pinsOutOfReach(pins, "s1", from)).toBe(1);
    expect(pinsOutOfReach(pins, "s1", lv95ToWgs84({ e: 2_557_000, n: 1_198_000 }))).toBe(2);
  });

  it("counts none when every pin stays within 1 km, and ignores other sites", () => {
    expect(pinsOutOfReach(pins, "s1", lv95ToWgs84({ e: 2_557_000, n: 1_199_300 }))).toBe(0);
    expect(pinsOutOfReach(pins, "s3", from)).toBe(0);
  });
});
