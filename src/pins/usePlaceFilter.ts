import { useState } from "react";
import type { Pin } from "../data/pin-row";
import type { PlaceFiltersProps } from "./PlaceFilters";
import {
  filterByPlace,
  linkedPlace,
  placesOfPins,
  type Place,
  type PlaceLake,
  type PlaceSite,
} from "./place-filter";

/**
 * The lake and site chosen on the page: the site the address names until the diver changes a list. The lists offer the
 * places of `pins`, which the other filters leave. Local to the page: coming back shows all.
 */
export function usePlaceFilter(
  pins: readonly Pin[],
  lakes: readonly PlaceLake[],
  sites: readonly PlaceSite[],
  linkedSiteId: string | null,
) {
  const [chosen, setChosen] = useState<Place | null>(null);
  const { lakeId, siteId } = chosen ?? linkedPlace(sites, linkedSiteId);
  const filters: PlaceFiltersProps = {
    ...placesOfPins(pins, sites, lakes, { lakeId, siteId }),
    lakeId,
    siteId,
    // A site of another lake would hide everything.
    onLake: (id) => setChosen({ lakeId: id, siteId: "" }),
    onSite: (id) => setChosen({ lakeId, siteId: id }),
  };
  const inPlace = (some: readonly Pin[]) => filterByPlace(some, sites, lakeId, siteId);
  return { inPlace, filters };
}
