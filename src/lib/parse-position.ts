import { LV03_OFFSET, lv95ToWgs84, type Wgs84 } from "./coords";

type Range = readonly [min: number, max: number];

/** Two numbers in a Swiss range, in order, and the point they give. */
type Grid = { first: Range; second: Range; toWgs84: (first: number, second: number) => Wgs84 };

// Switzerland's ranges, a little wide, tell which number is which and which format it is in.
const WGS84_GRID: Grid = {
  first: [45.8, 47.9],
  second: [5.9, 10.6],
  toWgs84: (lat, lon) => ({ lat, lon }),
};
const GRIDS: readonly Grid[] = [
  WGS84_GRID,
  {
    first: [2_480_000, 2_840_000],
    second: [1_070_000, 1_300_000],
    toWgs84: (e, n) => lv95ToWgs84({ e, n }),
  },
  {
    first: [480_000, 840_000],
    second: [70_000, 300_000],
    toWgs84: (e, n) => lv95ToWgs84({ e: e + LV03_OFFSET.e, n: n + LV03_OFFSET.n }),
  },
];

const within = (value: number, [min, max]: Range) => value >= min && value <= max;

function read(grid: Grid, first: number, second: number): Wgs84 | null {
  return within(first, grid.first) && within(second, grid.second)
    ? grid.toWgs84(first, second)
    : null;
}

const numberOf = (text: string | undefined) => Number((text ?? "0").replace(",", "."));

// An apostrophe, a typographic one, a modifier letter or a thin space between digits groups thousands.
const THOUSANDS = /(?<=\d)['’ʼ\u2009\u202f](?=\d)/g;
const DOT_PAIR = /^(\d+(?:\.\d+)?)\s*[,;/\s]\s*(\d+(?:\.\d+)?)$/;
// A decimal comma, only when the numbers are not parted by a comma too.
const COMMA_PAIR = /^(\d+(?:,\d+)?)\s*[;\s]\s*(\d+(?:,\d+)?)$/;

/** Two plain numbers, degrees or Swiss metres, in either order. */
function readNumbers(text: string): Wgs84 | null {
  const compact = text.trim().replace(THOUSANDS, "");
  const found = DOT_PAIR.exec(compact) ?? COMMA_PAIR.exec(compact);
  if (!found) return null;
  const [first, second] = [numberOf(found[1]), numberOf(found[2])];
  for (const grid of GRIDS) {
    const point = read(grid, first, second) ?? read(grid, second, first);
    if (point) return point;
  }
  return null;
}

const NUMBER = String.raw`(\d+(?:[.,]\d+)?)`;
const ANGLE = `${NUMBER}°(?:${NUMBER}′)?(?:${NUMBER}″)?`;
const LETTER = "([NSEWO])?";
const LETTERS_AFTER = new RegExp(`^${ANGLE}${LETTER}[,;/]?${ANGLE}${LETTER}$`, "i");
const LETTERS_BEFORE = new RegExp(`^${LETTER}${ANGLE}[,;/]?${LETTER}${ANGLE}$`, "i");

/** An angle with its hemisphere's axis; south and west, « O » for « ouest », count negative. */
type Angle = { valueDeg: number; axis: "lat" | "lon" | null };

const HEMISPHERES: Record<string, { axis: "lat" | "lon"; sign: number }> = {
  N: { axis: "lat", sign: 1 },
  S: { axis: "lat", sign: -1 },
  E: { axis: "lon", sign: 1 },
  W: { axis: "lon", sign: -1 },
  O: { axis: "lon", sign: -1 },
};

// Minutes or seconds of 60 or more make no angle: NaN then falls outside every range.
function angleOf([degrees, minutes, seconds, letter]: readonly (string | undefined)[]): Angle {
  const [d, m, s] = [numberOf(degrees), numberOf(minutes), numberOf(seconds)];
  const hemisphere = HEMISPHERES[letter?.toUpperCase() ?? ""];
  const valueDeg = m < 60 && s < 60 ? d + m / 60 + s / 3600 : Number.NaN;
  return { valueDeg: valueDeg * (hemisphere?.sign ?? 1), axis: hemisphere?.axis ?? null };
}

/** The two angles of a position written with « ° », hemisphere letters all before or all after. */
function readAngles(text: string): [Angle, Angle] | null {
  const compact = text
    .replace(/\s+/g, "")
    .replaceAll("''", "″")
    .replace(/["”]/g, "″")
    .replace(/['’]/g, "′");
  const after = LETTERS_AFTER.exec(compact);
  if (after) return [angleOf(after.slice(1, 5)), angleOf(after.slice(5, 9))];
  const before = LETTERS_BEFORE.exec(compact);
  if (!before) return null;
  const [, l1, d1, m1, s1, l2, d2, m2, s2] = before;
  return [angleOf([d1, m1, s1, l1]), angleOf([d2, m2, s2, l2])];
}

/** The hemisphere letters say which angle is the latitude; without them, the ranges do. */
function pointOfAngles([a, b]: [Angle, Angle]): Wgs84 | null {
  if (a.axis !== null && a.axis === b.axis) return null;
  if (a.axis === "lon" || b.axis === "lat") return read(WGS84_GRID, b.valueDeg, a.valueDeg);
  if (a.axis === "lat" || b.axis === "lon") return read(WGS84_GRID, a.valueDeg, b.valueDeg);
  return read(WGS84_GRID, a.valueDeg, b.valueDeg) ?? read(WGS84_GRID, b.valueDeg, a.valueDeg);
}

/**
 * A position typed or pasted in WGS 84 (decimal, or degrees, minutes and seconds), LV95 or LV03, in either order;
 * `null` when it is not recognised or not in Switzerland.
 */
export function parsePosition(text: string): Wgs84 | null {
  if (!text.includes("°")) return readNumbers(text);
  const angles = readAngles(text);
  return angles && pointOfAngles(angles);
}
