import { useEffect, useState, type RefObject } from "react";
import type { Lake } from "../data/lake-row";
import type { Site } from "../data/site-row";
import { SCREEN_PATHS } from "../lib/routes";
import { navigate } from "../links/useScreen";
import type { PinsLoad } from "../pins/usePins";
import type { PinsBoard } from "../pins/usePinsPanel";
import type { SearchSource } from "../search/SearchField";
import { lakeResults } from "./lake-results";
import { pinResults, type MapChoice } from "./pin-results";
import { siteResults } from "./site-results";
import type { useSitesOnMap } from "./useSitesOnMap";

/** What the top bar searches, and the result chosen: a request the map screen takes once it shows. */
export function useSearch(load: PinsLoad, sites: readonly Site[], lakes: readonly Lake[]) {
  const [choice, setChoice] = useState<MapChoice | null>(null);
  const choose = (chosen: MapChoice) => {
    setChoice(chosen);
    navigate(SCREEN_PATHS.map);
  };
  const source: SearchSource = {
    status: load.status,
    find: (query) => [
      ...lakeResults(lakes, query, choose),
      ...siteResults(sites, lakes, query, choose),
      ...(load.status === "loaded" ? pinResults(load.pins, sites, query, choose) : []),
    ],
  };
  return { source, request: { choice, onChosen: () => setChoice(null) } };
}

/** The zoom at which the map shows a pin found: close enough that no other pin hides it. */
const FOUND_PIN_ZOOM = 18;

/** Opens a choice on the map, unless a form is in progress: the search then says to finish it, and nothing moves. */
export function useMapChoice(
  { choice, onChosen }: ReturnType<typeof useSearch>["request"],
  board: PinsBoard,
  onMap: ReturnType<typeof useSitesOnMap>,
  mapTitle: RefObject<HTMLElement | null>,
): void {
  const formOpen = onMap.formOpen || board.placing || board.panel.form !== null;
  useEffect(() => {
    if (!choice) return;
    if (!formOpen) {
      if (choice.kind === "lake") {
        onMap.showLake(choice.bounds);
        // No sheet takes the keyboard: left in the field, a tablet's on-screen one would cover the lake.
        mapTitle.current?.focus();
      } else if (choice.kind === "site") onMap.showAround(choice.site);
      else board.selectPin(choice.pin, { zoom: FOUND_PIN_ZOOM, open: onMap.unfolded });
    }
    choice.settle(!formOpen);
    onChosen();
    // Only a new choice acts: the callbacks change at each render.
  }, [choice]);
}
