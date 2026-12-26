import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";

/** The pin's site and its number of pins; a press shows the site's sheet. */
export type PinSite = { name: string; pinCount: number; onOpen: (() => void) | null };

/** The site's line in a pin's location: a link to the site where one can be opened. */
export function PinSiteRow({ name, pinCount, onOpen }: PinSite) {
  const words = (
    <span className="sheet-info-text">
      {name} <span className="sheet-info-detail">{text.sites.pinCount(pinCount)}</span>
    </span>
  );
  if (!onOpen) {
    return (
      <li className="sheet-info-row">
        <Icon name="lake" />
        {words}
      </li>
    );
  }
  return (
    <li>
      <button type="button" className="sheet-info-row sheet-info-link" onClick={onOpen}>
        <Icon name="lake" />
        {words}
        <Icon name="chevron" />
      </button>
    </li>
  );
}
