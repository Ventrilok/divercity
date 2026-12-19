import type { Site } from "../data/site-row";
import type { LakeTiles } from "../lib/lake-tiles";
import { searchNames } from "../lib/search-names";
import type { SearchResult } from "../search/SearchList";
import { Icon } from "../ui/Icon";
import type { MapChoice } from "./pin-results";

/** The sites whose name holds the text, each with its lake's name, if it lies in one. */
export function siteResults(
  sites: readonly Site[],
  lakes: readonly LakeTiles[],
  query: string,
  choose: (choice: MapChoice) => void,
): SearchResult[] {
  const lakeNames = new Map(lakes.map(({ id, name }) => [id, name]));
  return searchNames(sites, query).map((site) => ({
    id: site.id,
    name: site.name,
    detail: (site.lakeId && lakeNames.get(site.lakeId)) || null,
    icon: <Icon name="place" />,
    onChoose: (settle) => choose({ kind: "site", site, settle }),
  }));
}
