import { text } from "../i18n/text";
import { allNames } from "../lib/lake-name";
import { PickList } from "../ui/PickList";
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

/** Two lists on the pins page: the water body, then its sites. Those without one come last, « Non précisé ». */
export function PlaceFilters({ lakes, sites, lakeId, siteId, onLake, onSite }: PlaceFiltersProps) {
  const options = [...lakes]
    .sort(byPlaceName)
    .map(({ id, name, names }) => ({ value: id, name, names: allNames(names) }));
  const withoutLake = lakeId === NO_LAKE || sites.some((site) => site.lakeId === null);
  const last = withoutLake ? { value: NO_LAKE, name: text.pinsPage.noLake } : undefined;
  return (
    <>
      <PickList
        className="pins-sort"
        label={text.pinsPage.lake}
        list={{ first: { value: "", name: text.pinsPage.allLakes }, options, last }}
        value={lakeId}
        // The lake already chosen keeps its site.
        onPick={(id) => id !== lakeId && onLake(id)}
      />
      <label className="pins-sort">
        {text.pinsPage.site}
        <select value={siteId} onChange={(event) => onSite(event.target.value)}>
          <option value="">{text.pinsPage.allSites}</option>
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
