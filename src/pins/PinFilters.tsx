import type { Pin, PinType } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { PinBadge } from "./PinBadge";
import { PIN_TYPE_LABELS, PIN_TYPES } from "./pin-types";
import "./pin-filters.css";
import { countByType } from "./visible-pins";

type Props = {
  types: ReadonlySet<PinType>;
  /** The pins of the site before filtering: each pill shows how many there are of its type. */
  allPins: readonly Pin[];
  onChange: (types: ReadonlySet<PinType>) => void;
};

export function PinFilters({ types, allPins, onChange }: Props) {
  const counts = countByType(allPins);
  const toggle = (type: PinType) => {
    const next = new Set(types);
    if (!next.delete(type)) next.add(type);
    onChange(next);
  };

  return (
    <fieldset className="pin-filters">
      <legend>{fr.filters.legend}</legend>
      <button
        type="button"
        className="pin-filters-all"
        onClick={() => onChange(types.size > 0 ? new Set() : new Set(PIN_TYPES))}
      >
        {types.size > 0 ? fr.filters.uncheckAll : fr.filters.checkAll}
      </button>
      {PIN_TYPES.map((type) => (
        <label key={type} className="pin-filter" data-checked={types.has(type)}>
          <input type="checkbox" checked={types.has(type)} onChange={() => toggle(type)} />
          <PinBadge type={type} />
          {PIN_TYPE_LABELS[type]}
          <span className="pin-filter-count number">{counts.get(type) ?? 0}</span>
        </label>
      ))}
    </fieldset>
  );
}
