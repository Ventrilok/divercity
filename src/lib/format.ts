/** To the whole metre, half up; through the tenth first, so the tiles' 23.499999 is the 23.5 the database keeps. */
export function roundDepthM(depthM: number): number {
  return Math.round(Math.round(depthM * 10) / 10);
}

/** A depth as every screen shows it. */
export function formatDepthM(depthM: number): string {
  return `${roundDepthM(depthM)} m`;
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

/** The day of an instant in Zurich, in the locale given, such as "fr-CH"; its month in full unless short is asked. */
export function formatDay(
  instant: string,
  locale: string,
  month: "long" | "short" = "long",
): string {
  return new Date(instant).toLocaleDateString(locale, {
    timeZone: "Europe/Zurich",
    day: "numeric",
    month,
    year: "numeric",
  });
}

/** The month of a day written YYYY-MM-DD, in the locale given, such as « décembre 2026 ». */
export function formatMonth(day: string, locale: string): string {
  return new Date(day).toLocaleDateString(locale, {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  });
}

// The Swedish locale writes dates as YYYY-MM-DD.
const isoDayFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" });

export function zurichDay(instant: Date): string {
  return isoDayFormat.format(instant);
}
