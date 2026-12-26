import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";
import { PIN_ORDERS, sortDirection, type PinOrder, type PinSorting } from "./sort-pins";

export type PinSortProps = {
  sorting: PinSorting;
  /** The order in use, pressed again, turns round. */
  onPress: (order: PinOrder) => void;
};

/** On a phone, which hides the table's headers: the order, and a button that turns it round. */
export function PinSort({ sorting, onPress }: PinSortProps) {
  return (
    <div className="pins-order">
      <label className="pins-sort">
        {text.pinsPage.sort}
        <select
          value={sorting.order}
          onChange={(event) => {
            const chosen = PIN_ORDERS.find((one) => one === event.target.value);
            if (chosen) onPress(chosen);
          }}
        >
          {PIN_ORDERS.map((one) => (
            <option key={one} value={one}>
              {text.pinsPage.orders[one]}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        className="pins-order-reverse"
        aria-label={text.pinsPage.reverse}
        aria-pressed={sorting.reversed}
        onClick={() => onPress(sorting.order)}
      >
        <Icon name={sortDirection(sorting)} />
      </button>
    </div>
  );
}
