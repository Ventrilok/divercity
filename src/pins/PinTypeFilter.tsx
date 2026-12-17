import type { Pin, PinType } from "../data/pin-row";
import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";
import { PinFilters } from "./PinFilters";
import { typeFilterSummary } from "./type-filter-summary";
import "./type-filter.css";

export type PinTypeFilterProps = {
  types: ReadonlySet<PinType>;
  /** The pins of the site before filtering: each type shows how many there are. */
  allPins: readonly Pin[];
  onChange: (types: ReadonlySet<PinType>) => void;
};

/** Over the map: « Type » opens the types to show, for the map and the list alike. */
export function PinTypeFilter({ types, allPins, onChange }: PinTypeFilterProps) {
  return (
    <div className="type-filter">
      <button type="button" className="type-filter-button" popoverTarget="pin-type-filter">
        {text.filters.type}
        <span className="type-filter-value">{typeFilterSummary(types)}</span>
        <Icon name="chevronDown" />
      </button>
      <div id="pin-type-filter" className="type-filter-list" popover="auto">
        <PinFilters types={types} allPins={allPins} onChange={onChange} />
      </div>
    </div>
  );
}
