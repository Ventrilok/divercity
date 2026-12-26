import { useState } from "react";
import type { Pin } from "../data/pin-row";
import { deepestShownM, upToDepth } from "./depth-filter";
import type { PlaceLake, PlaceSite } from "./place-filter";
import { filterBySeen, type SeenChoice } from "./seen-filter";
import type { SeenFilterProps } from "./SeenFilter";
import { usePlaceFilter } from "./usePlaceFilter";
import type { PinsBoard } from "./usePinsPanel";

type Context = {
  lakes: readonly PlaceLake[];
  sites: readonly PlaceSite[];
  linkedSiteId: string | null;
  sightings: PinsBoard["sightings"];
};

/**
 * The pins the page's filters leave together; `ofTypes` are those of the types chosen, here or on the map.
 * Each filter offers only what the others leave.
 */
export function useListFilters(
  all: readonly Pin[],
  ofTypes: readonly Pin[],
  { lakes, sites, linkedSiteId, sightings }: Context,
) {
  const [limitM, setLimitM] = useState<number | null>(null);
  const [asked, setAsked] = useState<SeenChoice>("all");
  // Signed out meanwhile, « Pas encore vues par moi » no longer means anything.
  const choice = asked === "mine" && !sightings.signedIn ? "all" : asked;
  const bySeen = (pins: readonly Pin[]) => filterBySeen(pins, choice, sightings.of);
  const seen: SeenFilterProps = {
    choice,
    choices: sightings.signedIn ? ["all", "seen", "never", "mine"] : ["all", "seen", "never"],
    onChange: setAsked,
  };
  const ofOthers = upToDepth(bySeen(ofTypes), limitM);
  const { inPlace, filters } = usePlaceFilter(ofOthers, lakes, sites, linkedSiteId);
  return {
    shown: inPlace(ofOthers),
    /** The pins the types are counted in. */
    typed: inPlace(upToDepth(bySeen(all), limitM)),
    place: filters,
    seen,
    depth: { deepestM: deepestShownM(inPlace(bySeen(ofTypes))), limitM, onChange: setLimitM },
  };
}
