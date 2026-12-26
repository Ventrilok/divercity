import type { ReactNode } from "react";
import type { Pin } from "../data/pin-row";
import { dateLocale, text } from "../i18n/text";
import { formatDay } from "../lib/format";
import type { DepthBadge } from "../ui/CardDepth";
import { depthText } from "../ui/depth-text";
import { PinBadge } from "./PinBadge";
import type { PinSortProps } from "./PinSort";
import { SortHeader } from "./SortHeader";
import type { SightingOf } from "./useSightings";
import "./pins-table.css";

type Props = {
  pins: readonly Pin[];
  sort: PinSortProps;
  /** `null` while the sightings are not read: the column stays away. */
  sightingOf: SightingOf | null;
  /** The way from a line to the pin on the map: the screen makes it, as it knows the addresses. */
  seeOnMap: (pin: Pin) => ReactNode;
};

/** The pin's sightings in the words of its badge. */
function SeenCell({ badge }: { badge: DepthBadge | null }) {
  return (
    <td className="pins-table-seen" data-old={badge?.old}>
      {badge?.lines[0]}
      <span className="pins-table-detail">{badge?.lines[1]}</span>
    </td>
  );
}

/** The site's pins a line each: name and type, depth, sightings, last change and by whom. */
export function PinsTable({ pins, sort, sightingOf, seeOnMap }: Props) {
  const { columns, by } = text.pinsPage;
  return (
    <table className="pins-table">
      <thead>
        <tr>
          <SortHeader order="name" {...sort} />
          <SortHeader order="depth" {...sort} />
          {sightingOf && <SortHeader order="seen" {...sort} />}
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
              <span className={pin.depthM === null ? "pins-table-detail" : "number"}>
                {depthText(pin)}
              </span>
            </td>
            {sightingOf && <SeenCell badge={sightingOf(pin).badge} />}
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
