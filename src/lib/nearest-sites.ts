import type { Wgs84 } from "./coords";
import { distanceM } from "./geodesy";

/** Every pin lies within this distance of its site's entry: the database refuses a pin farther away. */
export const SITE_RADIUS_M = 1000;

const collator = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

/** The sites whose entry lies within SITE_RADIUS_M of the point, the nearest first; at the same distance, by name. */
export function sitesInReach<T extends { name: string; entry: Wgs84 }>(
  sites: readonly T[],
  from: Wgs84,
): T[] {
  return sites
    .map((site) => ({ site, distance: distanceM(from, site.entry) }))
    .filter(({ distance }) => distance <= SITE_RADIUS_M)
    .sort((a, b) => a.distance - b.distance || collator.compare(a.site.name, b.site.name))
    .map(({ site }) => site);
}

/** How many of the site's live pins would lie more than SITE_RADIUS_M from this entry: the database refuses the move. */
export function pinsOutOfReach(
  pins: readonly { siteId: string; point: Wgs84 }[],
  siteId: string,
  entry: Wgs84,
): number {
  return pins.filter((pin) => pin.siteId === siteId && distanceM(entry, pin.point) > SITE_RADIUS_M)
    .length;
}
