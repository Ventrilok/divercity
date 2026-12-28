import { holds, type Bounds } from "./bounds";
import type { Wgs84 } from "./coords";

type Lake = { id: string; tilesUrl: string | null; bounds: Bounds | null };

// In square degrees: over Switzerland, enough to rank rectangles.
const areaOf = ({ west, east, south, north }: Bounds) => (east - west) * (north - south);

/**
 * The mapped lake with the smallest rectangle around the point, then the first id, or `null`. The rectangle is wider
 * than the lake: near a shore or a river it can be wrong, so this is only a suggestion.
 */
export function suggestedLake(lakes: readonly Lake[], point: Wgs84): string | null {
  const around = lakes.flatMap(({ id, tilesUrl, bounds }) =>
    tilesUrl !== null && bounds && holds(bounds, point) ? [{ id, area: areaOf(bounds) }] : [],
  );
  around.sort((a, b) => a.area - b.area || (a.id < b.id ? -1 : 1));
  return around[0]?.id ?? null;
}
