import type { PinType } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { PinBadge } from "./PinBadge";
import { PIN_TYPES, PIN_TYPE_LABELS } from "./pin-types";

type Props = {
  value: PinType | "";
  onChange: (type: PinType | "") => void;
};

export function TypeField({ value, onChange }: Props) {
  return (
    <label className="pin-field">
      <span className="pin-label">{fr.editor.type}</span>
      <span className="pin-type-row">
        {value !== "" && <PinBadge type={value} />}
        <select
          required
          value={value}
          onChange={(event) => {
            onChange(PIN_TYPES.find((candidate) => candidate === event.target.value) ?? "");
          }}
        >
          <option value="">{fr.editor.chooseType}</option>
          {PIN_TYPES.map((type) => (
            <option key={type} value={type}>
              {PIN_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}
