import type { Pin } from "../data/pin-row";
import { dateLocale, text } from "../i18n/text";
import { formatDay } from "../lib/format";
import { Icon } from "../ui/Icon";
import { IconButton } from "../ui/IconButton";
import type { PinSighting } from "../ui/pin-sighting";
import { PositionRow } from "../ui/PositionRow";
import { PinSiteRow, type PinSite } from "./PinSiteRow";

type Props = {
  pin: Pin;
  site: PinSite | null;
  sighting: PinSighting;
};

/** A pin's details, one per line with its icon: its site, its position, the diver's own sighting, its last change. */
export function PinInfo({ pin, site, sighting }: Props) {
  return (
    <ul className="sheet-info">
      {site && <PinSiteRow {...site} />}
      <PositionRow point={pin.point} />
      {sighting.mineAt && (
        <li className="sheet-info-row">
          <Icon name="check" />
          <span className="sheet-info-text">
            {text.sightings.byYou(formatDay(sighting.mineAt, dateLocale()))}
          </span>
          <IconButton
            icon="close"
            name={text.sightings.withdraw}
            word={text.sightings.withdraw}
            onPress={sighting.onWithdraw}
          />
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
