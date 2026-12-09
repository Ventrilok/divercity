import type { Lv95, Wgs84 } from "./coords";

export function formatDepthM(depthM: number): string {
  return `${depthM.toFixed(1).replace(".", ",")} m`;
}

/** A depth read from the map, not measured: the sign says it is an estimate. */
export function formatApproxDepthM(depthM: number): string {
  return `≈\u00a0${formatDepthM(depthM)}`;
}

// Written by hand: browsers disagree on the Swiss thousands separator (Chromium uses a narrow space, Node an apostrophe).
function formatMetres(valueM: number): string {
  return Math.round(valueM)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, "'");
}

export function formatDistanceM(distanceM: number): string {
  return `${formatMetres(distanceM)} m`;
}

export function formatBearingDeg(bearingDeg: number): string {
  return `${Math.round(bearingDeg) % 360}°`;
}

export function formatLv95(point: Lv95): string {
  return `${formatMetres(point.e)}, ${formatMetres(point.n)}`;
}

// Four decimals: about ten metres, as fine as a depth read under the pointer.
function formatDegrees(valueDeg: number): string {
  return `${valueDeg.toFixed(4).replace(".", ",")}°`;
}

/** Degrees north and east: every lake of the map lies in both. */
export function formatWgs84({ lat, lon }: Wgs84): string {
  return `${formatDegrees(lat)}\u00a0N ${formatDegrees(lon)}\u00a0E`;
}

const dayFormat = new Intl.DateTimeFormat("fr-CH", {
  timeZone: "Europe/Zurich",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function formatDay(instant: string): string {
  return dayFormat.format(new Date(instant));
}

// The Swedish locale writes dates as YYYY-MM-DD.
const isoDayFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" });

export function zurichDay(instant: Date): string {
  return isoDayFormat.format(instant);
}
