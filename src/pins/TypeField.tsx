import type { PinType } from "../data/pin-row";
import { text } from "../i18n/text";
import { PinBadge } from "./PinBadge";
import { PIN_TYPES } from "./pin-types";

type Props = {
  value: PinType | "";
  onChange: (type: PinType | "") => void;
};

export function TypeField({ value, onChange }: Props) {
  return (
    <label className="pin-field">
      <span className="pin-label">{text.editor.type}</span>
      <span className="pin-type-row">
        {value !== "" && <PinBadge type={value} />}
        <select
          required
          value={value}
          onChange={(event) => {
            onChange(PIN_TYPES.find((candidate) => candidate === event.target.value) ?? "");
          }}
        >
          <option value="">{text.editor.chooseType}</option>
          {PIN_TYPES.map((type) => (
            <option key={type} value={type}>
              {text.pinTypes[type]}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}
