import { zurichDay } from "../lib/format";

export function exportFileName(siteId: string, now: Date, extension: "csv" | "geojson"): string {
  return `divercity-${siteId}-${zurichDay(now)}.${extension}`;
}
