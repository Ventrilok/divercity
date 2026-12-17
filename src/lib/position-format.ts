import { LV03_OFFSET, wgs84ToLv95, type Wgs84 } from "./coords";

/** The ways a diver can choose to see positions; WGS 84 decimal first, the default. */
export const COORDINATE_FORMATS = ["wgs84", "dms", "lv95", "lv03"] as const;
export type CoordinateFormat = (typeof COORDINATE_FORMATS)[number];

/** A saved choice, unchecked; anything unknown or missing gives WGS 84 decimal. */
export function coordinateFormatOf(saved: unknown): CoordinateFormat {
  return COORDINATE_FORMATS.find((format) => format === saved) ?? "wgs84";
}

const TENTHS_OF_SECOND_PER_DEG = 36_000;

// Rounded as a whole first, so 59.96″ becomes the next minute, never « 60.0″ ».
function dms(valueDeg: number, positive: string, negative: string): string {
  const tenths = Math.round(Math.abs(valueDeg) * TENTHS_OF_SECOND_PER_DEG);
  const deg = Math.floor(tenths / TENTHS_OF_SECOND_PER_DEG);
  const min = Math.floor((tenths % TENTHS_OF_SECOND_PER_DEG) / 600);
  const sec = ((tenths % 600) / 10).toFixed(1).padStart(4, "0");
  return `${deg}°${String(min).padStart(2, "0")}′${sec}″${valueDeg < 0 ? negative : positive}`;
}

/** Swiss metres to the centimetre, thousands parted by an apostrophe: 2'553'000.00. */
const swissMetres = (metres: number) => metres.toFixed(2).replace(/\B(?=(\d{3})+\.)/g, "'");

/** How every pin's and site's position is shown. Five decimals of a degree are about a metre. */
export function formatPosition(point: Wgs84, format: CoordinateFormat): string {
  if (format === "dms") return `${dms(point.lat, "N", "S")}, ${dms(point.lon, "E", "W")}`;
  if (format === "wgs84") return `${point.lat.toFixed(5)}, ${point.lon.toFixed(5)}`;
  const { e, n } = wgs84ToLv95(point);
  const offset = format === "lv03" ? LV03_OFFSET : { e: 0, n: 0 };
  return `${swissMetres(e - offset.e)}, ${swissMetres(n - offset.n)}`;
}
