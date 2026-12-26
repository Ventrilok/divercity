import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";
import type { PinSortProps } from "./PinSort";
import { sortDirection, type PinOrder } from "./sort-pins";

/** A column's title, pressed to sort by it. On a phone, a plain title for screen readers: the menu sorts there. */
export function SortHeader({ order, sorting, onPress }: PinSortProps & { order: PinOrder }) {
  const label = text.pinsPage.columns[order];
  const direction = sorting.order === order ? sortDirection(sorting) : undefined;
  return (
    <th scope="col" aria-sort={direction}>
      <span className="pins-table-title">{label}</span>
      <button type="button" onClick={() => onPress(order)}>
        {label}
        <Icon name={direction ?? "sortable"} />
      </button>
    </th>
  );
}
