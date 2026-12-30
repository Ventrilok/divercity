import { describe, expect, it } from "vitest";
import {
  formatBearingDeg,
  formatDay,
  formatDepthM,
  formatDistanceM,
  formatMonth,
  zurichDay,
} from "./format";

describe("formatDepthM", () => {
  it("rounds a depth to the whole metre, half up", () => {
    expect(formatDepthM(23.4)).toBe("23 m");
    expect(formatDepthM(23.5)).toBe("24 m");
    expect(formatDepthM(0.4)).toBe("0 m");
  });

  it("rounds a tile's 23.5 up, whatever its floating-point noise", () => {
    expect(formatDepthM(23.499999999)).toBe("24 m");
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

describe("formatMonth", () => {
  it("writes the month in the language given", () => {
    expect(formatMonth("2026-12-01", "fr-CH")).toBe("décembre 2026");
    expect(formatMonth("2026-12-31", "de-CH")).toBe("Dezember 2026");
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
