import type { Lake } from "../data/lake-row";
import type { Site } from "../data/site-row";
import { text } from "../i18n/text";
import { boundsAroundAll } from "../lib/geodesy";
import { SITE_RADIUS_M } from "../lib/nearest-sites";
import { searchNames } from "../lib/search-names";
import type { SearchResult } from "../search/SearchList";
import { Icon } from "../ui/Icon";
import type { MapChoice } from "./pin-results";

/**
 * The water bodies whose name holds the text. With a depth map, the map shows the whole lake; without one, all its
 * sites and what lies around them. Those with nothing to show, or whose extent could not be read, are left out.
 */
export function lakeResults(
  lakes: readonly Lake[],
  sites: readonly Site[],
  query: string,
  choose: (choice: MapChoice) => void,
): SearchResult[] {
  return searchNames(lakes, query).flatMap(({ id, name, kind, tilesUrl, bounds: extent }) => {
    const mapped = tilesUrl !== null;
    const entries = sites.filter(({ lakeId }) => lakeId === id).map(({ entry }) => entry);
    const bounds = mapped ? extent : boundsAroundAll(entries, SITE_RADIUS_M);
    if (!bounds) return [];
    return {
      id: `lake-${id}`,
      name,
      detail: mapped
        ? null
        : `${text.sites.lakeKind[kind]} · ${text.sites.siteCount(entries.length)}`,
      icon: <Icon name="lake" />,
      onChoose: (settle) => choose({ kind: "lake", bounds, settle }),
    };
  });
}
