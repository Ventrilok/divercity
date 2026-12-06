import type { Wgs84 } from "../lib/coords";

/** The two ends of a measure; `to` is `null` until the second tap. */
export type MeasurePoints = { from: Wgs84; to: Wgs84 | null };

/** A tap opens a measure, the next ends it, and the one after starts a new measure. */
export function addMeasurePoint(points: MeasurePoints | null, point: Wgs84): MeasurePoints {
  if (points && !points.to) return { from: points.from, to: point };
  return { from: point, to: null };
}
