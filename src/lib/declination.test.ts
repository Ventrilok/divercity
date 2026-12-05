import { describe, expect, it } from "vitest";
import { declinationDeg, magneticBearingDeg } from "./declination";

describe("declination", () => {
  it("starts from the 2026 model value", () => {
    expect(declinationDeg(new Date(Date.UTC(2026, 0, 1)))).toBeCloseTo(3.146, 3);
  });

  it("drifts east as the model says", () => {
    expect(declinationDeg(new Date(Date.UTC(2030, 0, 1)))).toBeCloseTo(3.658, 2);
  });

  it("turns a true bearing into a magnetic one, kept between 0 and 360", () => {
    expect(magneticBearingDeg(36.4596, new Date(Date.UTC(2026, 11, 5)))).toBeCloseTo(33.195, 2);
    expect(magneticBearingDeg(1, new Date(Date.UTC(2026, 0, 1)))).toBeCloseTo(357.854, 3);
  });
});
