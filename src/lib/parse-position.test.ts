import { describe, expect, it } from "vitest";
import { distanceM } from "./geodesy";
import { parsePosition } from "./parse-position";

// The owner's four writings of one point.
const WGS84 = "46.539957, 6.592420";
const DMS = "46° 32′ 23.85″ N 6° 35′ 32.71″ E";
const LV95 = "2'535'088.66, 1'154'647.23";
const LV03 = "535'089.07, 154'646.71";
const POINT = { lat: 46.539957, lon: 6.59242 };

function metresFromPoint(text: string): number {
  const point = parsePosition(text);
  if (!point) throw new Error(`Not recognised: ${text}`);
  return distanceM(point, POINT);
}

describe("parsePosition", () => {
  it.each([WGS84, DMS, LV95, LV03])("reads the owner's « %s » as the same point", (text) => {
    expect(metresFromPoint(text)).toBeLessThan(2);
  });

  it.each(["6.592420, 46.539957", "1'154'647.23, 2'535'088.66", "154'646.71, 535'089.07"])(
    "finds which number is which in « %s »",
    (text) => {
      expect(metresFromPoint(text)).toBeLessThan(2);
    },
  );

  it.each([
    "2535088.66, 1154647.23",
    "2’535’088.66 / 1’154’647.23",
    "2ʼ535ʼ088.66;1ʼ154ʼ647.23",
    "2\u2009535\u2009088.66, 1\u2009154\u2009647.23",
    "2\u202f535\u202f088.66 1\u202f154\u202f647.23",
    "535089.07 154646.71",
  ])("reads Swiss coordinates with or without thousands separators: « %s »", (text) => {
    expect(metresFromPoint(text)).toBeLessThan(2);
  });

  it.each(["46.539957;6.592420", "46.539957/6.592420", "  46.539957   6.592420  "])(
    "takes a semicolon, a slash or spaces between the numbers: « %s »",
    (text) => {
      expect(metresFromPoint(text)).toBeLessThan(2);
    },
  );

  it.each(["46,539957 6,592420", "46,539957; 6,592420"])(
    "reads decimal commas when spaces or a semicolon part the numbers: « %s »",
    (text) => {
      expect(metresFromPoint(text)).toBeLessThan(2);
    },
  );

  it.each([
    "N 46° 32′ 23.85″ E 6° 35′ 32.71″",
    `46°32'23.85"N 6°35'32.71"E`,
    "46°32'23.85''N, 6°35'32.71''E",
    "46° 32.397′ N 6° 35.545′ E",
    "N46°32.397' E6°35.545'",
    "6° 35′ 32.71″ E 46° 32′ 23.85″ N",
    "46° 32′ 23,85″ 6° 35′ 32,71″",
    "46.539957°, 6.592420°",
  ])("reads degrees, minutes and seconds: « %s »", (text) => {
    expect(metresFromPoint(text)).toBeLessThan(2);
  });

  it.each([
    ["one number", "46.539957"],
    ["three numbers", "46.5, 6.5, 7"],
    ["a decimal comma beside a comma", "46,539957, 6,592420"],
    ["a point in Paris", "48.8566, 2.3522"],
    ["a northing beyond Switzerland", "2'600'000, 1'400'000"],
    ["a longitude west", "46° 32′ N 6° 35′ O"],
    ["two latitudes", "46° 32′ N 46° 35′ N"],
    ["minutes past 59", "46° 75′ N 6° 35′ E"],
    ["words", "bouée jaune"],
    ["nothing", ""],
  ])("refuses %s", (_, text) => {
    expect(parsePosition(text)).toBeNull();
  });
});
