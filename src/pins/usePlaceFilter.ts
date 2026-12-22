import { useState } from "react";
import type { Pin } from "../data/pin-row";
import type { PlaceFiltersProps } from "./PlaceFilters";
import {
  filterByPlace,
  linkedPlace,
  type Place,
  type PlaceLake,
  type PlaceSite,
} from "./place-filter";

/**
 * The lake and site chosen on the page, and the pins they leave: those of the site the address names until the diver
 * changes a list. Local to the page: coming back shows all.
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
    lakes,
    sites,
    lakeId,
    siteId,
    // A site of another lake would hide everything.
    onLake: (id) => setChosen({ lakeId: id, siteId: "" }),
    onSite: (id) => setChosen({ lakeId, siteId: id }),
  };
  return { shown: filterByPlace(pins, sites, lakeId, siteId), filters };
}
