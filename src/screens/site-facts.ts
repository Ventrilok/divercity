import type { Pin } from "../data/pin-row";
import type { Site } from "../data/site-row";
import { deepestPin } from "../lib/deepest-pin";
import type { LakeTiles } from "../lib/lake-tiles";
import type { MapSite } from "../map/SiteMarkers";
import { depthText } from "../ui/depth-text";

/** Each site with what its card under the pointer says: its lake, its deepest pin and its number of pins. */
export function sitesWithFacts(
  sites: readonly Site[],
  pins: readonly Pin[],
  lakes: readonly LakeTiles[],
): MapSite[] {
  return sites.map((site) => {
    const deepest = deepestPin(pins, site.id);
    const facts = {
      lake: lakes.find(({ id }) => id === site.lakeId)?.name ?? null,
      depth: deepest ? depthText(deepest) : null,
      depthSource: deepest?.depthSource ?? null,
      pinCount: pins.filter(({ siteId }) => siteId === site.id).length,
    };
    return { ...site, facts };
  });
}
