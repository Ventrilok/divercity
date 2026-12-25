import type { ReactNode } from "react";
import type { Pin } from "../data/pin-row";
import { dateLocale, text } from "../i18n/text";
import { formatDay } from "../lib/format";
import { depthText } from "../ui/depth-text";
import { PinBadge } from "./PinBadge";
import type { PinSortProps } from "./PinSort";
import { SortHeader } from "./SortHeader";
import "./pins-table.css";

type Props = {
  pins: readonly Pin[];
  sort: PinSortProps;
  /** The way from a line to the pin on the map: the screen makes it, as it knows the addresses. */
  seeOnMap: (pin: Pin) => ReactNode;
};

/** The site's pins a line each: name and type, depth and where it comes from, last change and by whom. */
export function PinsTable({ pins, sort, seeOnMap }: Props) {
  const { columns, source, by } = text.pinsPage;
  return (
    <table className="pins-table">
      <thead>
        <tr>
          <SortHeader order="name" {...sort} />
          <SortHeader order="depth" {...sort} />
          <SortHeader order="updated" {...sort} />
          <th scope="col">
            <span className="visually-hidden">{columns.actions}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {pins.map((pin) => (
          <tr key={pin.id}>
            <td className="pins-table-name">
              <div>
                <PinBadge type={pin.type} />
                <span>
                  <strong>{pin.name}</strong>
                  <span className="pins-table-detail">{text.pinTypes[pin.type]}</span>
                </span>
              </div>
            </td>
            <td>
              <span
                className={pin.depthM === null ? "pins-table-detail" : "number"}
                data-source={pin.depthSource ?? undefined}
              >
                {depthText(pin)}
              </span>
              {pin.depthSource && (
                <span className="pins-table-detail">{source[pin.depthSource]}</span>
              )}
            </td>
            <td>
              {formatDay(pin.updatedAt, dateLocale())}
              {pin.authorName && <span className="pins-table-detail">{by(pin.authorName)}</span>}
            </td>
            <td className="pins-table-action">{seeOnMap(pin)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
