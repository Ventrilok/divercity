import type { Pin } from "../data/pin-row";
import { dateLocale, text } from "../i18n/text";
import { formatDay } from "../lib/format";
import { Icon } from "../ui/Icon";
import { PositionRow } from "../ui/PositionRow";
import { PinSiteRow, type PinSite } from "./PinSiteRow";

type Props = { pin: Pin; site: PinSite | null };

/** A pin's details, one per line with its icon: its site, its position, its last change. */
export function PinInfo({ pin, site }: Props) {
  return (
    <ul className="sheet-info">
      {site && <PinSiteRow {...site} />}
      <PositionRow point={pin.point} />
      <li className="sheet-info-row pin-modified">
        <Icon name="history" />
        <span className="sheet-info-text">
          {text.pins.modified(formatDay(pin.updatedAt, dateLocale()), pin.authorName)}
        </span>
      </li>
    </ul>
  );
}
