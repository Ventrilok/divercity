import type { PinType } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { PIN_COLORS, PIN_TYPE_LABELS, PIN_TYPES } from "./pin-types";
import "./pin-filters.css";

type Props = {
  types: ReadonlySet<PinType>;
  onChange: (types: ReadonlySet<PinType>) => void;
};

export function PinFilters({ types, onChange }: Props) {
  const toggle = (type: PinType) => {
    const next = new Set(types);
    if (!next.delete(type)) next.add(type);
    onChange(next);
  };

  return (
    <fieldset className="pin-filters">
      <legend>{fr.filters.legend}</legend>
      {PIN_TYPES.map((type) => (
        <label key={type} className="pin-filter">
          <input type="checkbox" checked={types.has(type)} onChange={() => toggle(type)} />
          <span className="pin-dot" style={{ background: PIN_COLORS[type] }} />
          {PIN_TYPE_LABELS[type]}
        </label>
      ))}
    </fieldset>
  );
}
