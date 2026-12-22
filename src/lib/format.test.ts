import { describe, expect, it } from "vitest";
import {
  formatBearingDeg,
  formatApproxDepthM,
  formatDay,
  formatDepthM,
  formatDistanceM,
  zurichDay,
} from "./format";

describe("formatDepthM", () => {
  it("writes depths to the decimetre with a decimal comma", () => {
    expect(formatDepthM(121.4)).toBe("121,4 m");
    expect(formatDepthM(3)).toBe("3,0 m");
  });
});

describe("formatApproxDepthM", () => {
  it("rounds a depth read from the map to the metre, after an approximation sign and a no-break space", () => {
    expect(formatApproxDepthM(12.4)).toBe("≈\u00a012 m");
    expect(formatApproxDepthM(26.8)).toBe("≈\u00a027 m");
  });
});

describe("formatDay", () => {
  it("writes the day of an instant in full, in French", () => {
    expect(formatDay("2026-12-05T06:37:41.209274+00:00", "fr-CH")).toBe("5 décembre 2026");
  });

  it("uses the day in Zurich, winter time", () => {
    expect(formatDay("2026-12-05T23:30:00+00:00", "fr-CH")).toBe("6 décembre 2026");
  });

  it("uses the day in Zurich, summer time", () => {
    expect(formatDay("2026-07-14T22:30:00+00:00", "fr-CH")).toBe("15 juillet 2026");
  });

  it("writes the day in the language given", () => {
    expect(formatDay("2026-12-05T06:37:41Z", "de-CH")).toBe("5. Dezember 2026");
    expect(formatDay("2026-12-05T06:37:41Z", "en-GB")).toBe("5 December 2026");
  });
});

describe("zurichDay", () => {
  it("writes the Zurich day as YYYY-MM-DD in summer time", () => {
    expect(zurichDay(new Date("2026-07-14T22:30:00Z"))).toBe("2026-07-15");
  });
});

describe("formatDistanceM", () => {
  it("writes a distance to the metre", () => {
    expect(formatDistanceM(99.999)).toBe("100 m");
    expect(formatDistanceM(1203.6)).toBe("1'204 m");
  });
});

describe("formatBearingDeg", () => {
  it("writes a bearing to the degree", () => {
    expect(formatBearingDeg(33.19)).toBe("33°");
    expect(formatBearingDeg(359.6)).toBe("0°");
  });
});
