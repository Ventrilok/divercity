import { fr } from "../i18n/fr";
import { byPlaceName, NO_LAKE, sitesOfLake, type PlaceLake, type PlaceSite } from "./place-filter";

export type PlaceFiltersProps = {
  lakes: readonly PlaceLake[];
  sites: readonly PlaceSite[];
  /** `""` is « all ». */
  lakeId: string;
  siteId: string;
  onLake: (lakeId: string) => void;
  onSite: (siteId: string) => void;
};

/** Two lists on the pins page: the lake, then the sites of that lake. Sites off every lake come last, « Hors lac ». */
export function PlaceFilters({ lakes, sites, lakeId, siteId, onLake, onSite }: PlaceFiltersProps) {
  return (
    <>
      <label className="pins-sort">
        {fr.pinsPage.lake}
        <select value={lakeId} onChange={(event) => onLake(event.target.value)}>
          <option value="">{fr.pinsPage.allLakes}</option>
          {[...lakes].sort(byPlaceName).map((lake) => (
            <option key={lake.id} value={lake.id}>
              {lake.name}
            </option>
          ))}
          {sites.some((site) => site.lakeId === null) && (
            <option value={NO_LAKE}>{fr.pinsPage.noLake}</option>
          )}
        </select>
      </label>
      <label className="pins-sort">
        {fr.pinsPage.site}
        <select value={siteId} onChange={(event) => onSite(event.target.value)}>
          <option value="">{fr.pinsPage.allSites}</option>
          {sitesOfLake(sites, lakeId).map((site) => (
            <option key={site.id} value={site.id}>
              {site.name}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
