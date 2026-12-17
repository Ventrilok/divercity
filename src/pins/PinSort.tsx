import { text } from "../i18n/text";
import { PIN_ORDERS, type PinOrder } from "./sort-pins";

type Props = { order: PinOrder; onChange: (order: PinOrder) => void };

export function PinSort({ order, onChange }: Props) {
  return (
    <label className="pins-sort">
      {text.pinsPage.sort}
      <select
        value={order}
        onChange={(event) => {
          const chosen = PIN_ORDERS.find((one) => one === event.target.value);
          if (chosen) onChange(chosen);
        }}
      >
        {PIN_ORDERS.map((one) => (
          <option key={one} value={one}>
            {text.pinsPage.orders[one]}
          </option>
        ))}
      </select>
    </label>
  );
}
