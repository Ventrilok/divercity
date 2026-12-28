import type { Lake } from "../data/lake-row";
import { searchNames } from "../lib/search-names";
import type { SearchResult } from "../search/SearchList";
import { Icon } from "../ui/Icon";
import type { MapChoice } from "./pin-results";

/** The lakes whose name holds the text, but those without a depth map or whose extent could not be read. */
export function lakeResults(
  lakes: readonly Lake[],
  query: string,
  choose: (choice: MapChoice) => void,
): SearchResult[] {
  return searchNames(lakes, query).flatMap(({ id, name, bounds }) =>
    bounds
      ? {
          id: `lake-${id}`,
          name,
          detail: null,
          icon: <Icon name="lake" />,
          onChoose: (settle) => choose({ kind: "lake", bounds, settle }),
        }
      : [],
  );
}
