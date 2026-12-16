import { useState } from "react";
import type { Pin } from "../data/pin-row";
import type { PlaceFiltersProps } from "./PlaceFilters";
import { filterByPlace, type PlaceLake, type PlaceSite } from "./place-filter";

/** The lake and site chosen on the page, and the pins they leave. Local to the page: coming back shows all. */
export function usePlaceFilter(
  pins: readonly Pin[],
  lakes: readonly PlaceLake[],
  sites: readonly PlaceSite[],
) {
  const [lakeId, setLakeId] = useState("");
  const [siteId, setSiteId] = useState("");
  const filters: PlaceFiltersProps = {
    lakes,
    sites,
    lakeId,
    siteId,
    // A site of another lake would hide everything.
    onLake: (id) => {
      setLakeId(id);
      setSiteId("");
    },
    onSite: setSiteId,
  };
  return { shown: filterByPlace(pins, sites, lakeId, siteId), filters };
}
