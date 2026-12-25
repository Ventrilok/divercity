import { useState } from "react";
import type { Pin } from "../data/pin-row";
import { deepestShownM, upToDepth } from "./depth-filter";
import type { PlaceLake, PlaceSite } from "./place-filter";
import { usePlaceFilter } from "./usePlaceFilter";

type Places = {
  lakes: readonly PlaceLake[];
  sites: readonly PlaceSite[];
  linkedSiteId: string | null;
};

/**
 * The pins the page's filters leave together; `ofTypes` are those of the types chosen, here or on the map.
 * Each filter offers only what the others leave.
 */
export function useListFilters(
  all: readonly Pin[],
  ofTypes: readonly Pin[],
  { lakes, sites, linkedSiteId }: Places,
) {
  const [limitM, setLimitM] = useState<number | null>(null);
  const ofTypesAndDepth = upToDepth(ofTypes, limitM);
  const { inPlace, filters } = usePlaceFilter(ofTypesAndDepth, lakes, sites, linkedSiteId);
  return {
    shown: inPlace(ofTypesAndDepth),
    /** The pins the types are counted in. */
    typed: inPlace(upToDepth(all, limitM)),
    place: filters,
    depth: { deepestM: deepestShownM(inPlace(ofTypes)), limitM, onChange: setLimitM },
  };
}
