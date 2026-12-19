import type { Pin } from "../data/pin-row";
import type { Site } from "../data/site-row";
import type { Bounds } from "../lib/bounds";
import { searchNames } from "../lib/search-names";
import { PinBadge } from "../pins/PinBadge";
import type { SearchResult } from "../search/SearchList";
import { depthText } from "../ui/depth-text";

/** A search result chosen, for the map to open. */
export type MapChoice = { settle: (opened: boolean) => void } & (
  { kind: "lake"; bounds: Bounds } | { kind: "site"; site: Site } | { kind: "pin"; pin: Pin }
);

/** The pins whose name holds the text; their site and depth tell apart those of the same name. */
export function pinResults(
  pins: readonly Pin[],
  sites: readonly Site[],
  query: string,
  choose: (choice: MapChoice) => void,
): SearchResult[] {
  const siteNames = new Map(sites.map(({ id, name }) => [id, name]));
  return searchNames(pins, query).map((pin) => {
    const depth = pin.depthM === null ? null : depthText(pin);
    return {
      id: pin.id,
      name: pin.name,
      detail: [siteNames.get(pin.siteId), depth].filter(Boolean).join(" · ") || null,
      icon: <PinBadge type={pin.type} />,
      onChoose: (settle) => choose({ kind: "pin", pin, settle }),
    };
  });
}
