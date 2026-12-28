import { describe, expect, it } from "vitest";
import { isInSwitzerland } from "./switzerland";

describe("isInSwitzerland", () => {
  it.each([
    ["Boudry", 46.9524, 6.8738],
    ["Ouchy", 46.5053, 6.6268],
    ["Kreuzlingen", 47.65, 9.18],
  ])("holds %s", (_place, lat, lon) => {
    expect(isInSwitzerland({ lat, lon })).toBe(true);
  });

  it.each([
    ["Évian", 46.4015, 6.5885],
    ["Konstanz", 47.67, 9.185],
    ["Vaduz", 47.141, 9.521],
    ["Campione d'Italia, an enclave", 45.9695, 8.971],
    ["Büsingen, an enclave", 47.6965, 8.69],
    ["the Red Sea", 27.9, 34.3],
  ])("leaves out %s", (_place, lat, lon) => {
    expect(isInSwitzerland({ lat, lon })).toBe(false);
  });
});
