import type { Lake } from "../data/lake-row";
import type { Site } from "../data/site-row";
import { text } from "../i18n/text";
import { boundsAroundAll } from "../lib/geodesy";
import { allNames } from "../lib/lake-name";
import { SITE_RADIUS_M } from "../lib/nearest-sites";
import { searchNames } from "../lib/search-names";
import type { SearchResult } from "../search/SearchList";
import { Icon } from "../ui/Icon";
import type { MapChoice } from "./pin-results";

const namesOf = ({ names }: Lake) => allNames(names);

/** The name that holds the text when the one shown does not; else `null`. */
function otherNameFound(lake: Lake, query: string): string | null {
  const found = searchNames(
    namesOf(lake).map((name) => ({ name })),
    query,
  );
  return found.some(({ name }) => name === lake.name) ? null : (found[0]?.name ?? null);
}

/**
 * The water bodies with a name that holds the text, in any language. With a depth map, the map shows the whole lake;
 * without one, all its sites and what lies around them. Those with nothing to show, or whose extent could not be read,
 * are left out.
 */
export function lakeResults(
  lakes: readonly Lake[],
  sites: readonly Site[],
  query: string,
  choose: (choice: MapChoice) => void,
): SearchResult[] {
  return searchNames(lakes, query, namesOf).flatMap((lake) => {
    const { id, name, kind, tilesUrl, bounds: extent } = lake;
    const mapped = tilesUrl !== null;
    const entries = sites.filter(({ lakeId }) => lakeId === id).map(({ entry }) => entry);
    const bounds = mapped ? extent : boundsAroundAll(entries, SITE_RADIUS_M);
    if (!bounds) return [];
    const details = [
      otherNameFound(lake, query),
      ...(mapped ? [] : [text.sites.lakeKind[kind], text.sites.siteCount(entries.length)]),
    ];
    return {
      id: `lake-${id}`,
      name,
      detail: details.filter(Boolean).join(" · ") || null,
      icon: <Icon name="lake" />,
      onChoose: (settle) => choose({ kind: "lake", bounds, settle }),
    };
  });
}
