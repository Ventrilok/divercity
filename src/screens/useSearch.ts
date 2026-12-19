import { useEffect, useState } from "react";
import type { Site } from "../data/site-row";
import { SCREEN_PATHS } from "../lib/routes";
import { navigate } from "../links/useScreen";
import type { PinsLoad } from "../pins/usePins";
import type { SearchSource } from "../search/SearchField";
import { pinResults, type MapChoice } from "./pin-results";

/** What the top bar searches, and the result chosen: a request the map screen takes once it shows. */
export function useSearch(load: PinsLoad, sites: readonly Site[]) {
  const [choice, setChoice] = useState<MapChoice | null>(null);
  const choose = (chosen: MapChoice) => {
    setChoice(chosen);
    navigate(SCREEN_PATHS.map);
  };
  const source: SearchSource = {
    status: load.status,
    find: (query) => (load.status === "loaded" ? pinResults(load.pins, sites, query, choose) : []),
  };
  return { source, request: { choice, onChosen: () => setChoice(null) } };
}

/** Opens a choice on the map as a tap on its drop does: a form in progress only asks to be finished. */
export function useMapChoice(
  choice: MapChoice | null,
  onChosen: () => void,
  selectPin: (id: string) => void,
): void {
  useEffect(() => {
    if (!choice) return;
    selectPin(choice.pin.id);
    onChosen();
    // Only a new choice acts: the callbacks change at each render.
  }, [choice]);
}
