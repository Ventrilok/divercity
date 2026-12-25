import type { Pin } from "../data/pin-row";
import { dateLocale, text } from "../i18n/text";
import { formatDay } from "../lib/format";
import { Icon } from "../ui/Icon";
import { PositionRow } from "../ui/PositionRow";
import { PinSiteRow, type PinSite } from "./PinSiteRow";

type Props = {
  pin: Pin;
  site: PinSite | null;
  /** When the signed-in diver last saw it; `null` if never. */
  seenAt: string | null;
};

/** A pin's details, one per line with its icon: its site, its position, the diver's own sighting, its last change. */
export function PinInfo({ pin, site, seenAt }: Props) {
  return (
    <ul className="sheet-info">
      {site && <PinSiteRow {...site} />}
      <PositionRow point={pin.point} />
      {seenAt && (
        <li className="sheet-info-row">
          <Icon name="check" />
          <span className="sheet-info-text">
            {text.sightings.byYou(formatDay(seenAt, dateLocale()))}
          </span>
        </li>
      )}
      <li className="sheet-info-row pin-modified">
        <Icon name="history" />
        <span className="sheet-info-text">
          {text.pins.modified(formatDay(pin.updatedAt, dateLocale()), pin.authorName)}
        </span>
      </li>
    </ul>
  );
}
