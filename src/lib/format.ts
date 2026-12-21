export function formatDepthM(depthM: number): string {
  return `${depthM.toFixed(1).replace(".", ",")} m`;
}

/** A depth read from the map, not measured: rounded to the metre, and the sign says it is an estimate. */
export function formatApproxDepthM(depthM: number): string {
  return `≈\u00a0${Math.round(depthM)} m`;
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

/** The day of an instant in Zurich, written in full in the locale given, such as "fr-CH". */
export function formatDay(instant: string, locale: string): string {
  return new Date(instant).toLocaleDateString(locale, {
    timeZone: "Europe/Zurich",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// The Swedish locale writes dates as YYYY-MM-DD.
const isoDayFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" });

export function zurichDay(instant: Date): string {
  return isoDayFormat.format(instant);
}
