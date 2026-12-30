import type { Place } from "../data/places-repository";
import { dateLocale, text } from "../i18n/text";
import { directionsUrl } from "../lib/directions";
import { formatDistanceM } from "../lib/format";
import { openingHoursText } from "../lib/opening-hours";
import { Icon } from "../ui/Icon";
import { SiteFactRow } from "./SiteFactRow";

const ICONS = {
  defibrillator: "heart",
  parking: "parking",
  toilets: "toilets",
  stop: "bus",
} as const satisfies Record<Place["kind"], string>;

/** A place near the site, as a link to the way there; `note` is a diver's text on the same matter. */
export function PlaceRow({ place, note }: { place: Place; note?: string }) {
  const { kind, name, openingHours, point, distanceM } = place;
  const { kinds, hours: words } = text.sites.places;
  const unknown = kind === "defibrillator" ? words.unknown : null;
  const hours = openingHoursText(openingHours, dateLocale(), words) ?? unknown;
  return (
    <SiteFactRow icon={ICONS[kind]} note={note}>
      <a
        className="site-place"
        href={directionsUrl(point)}
        target="_blank"
        rel="noopener noreferrer"
      >
        <span className="site-place-head">
          <span className="site-place-kind">{kinds[kind]}</span>{" "}
          <span className="number">{formatDistanceM(Math.round(distanceM / 10) * 10)}</span>
          <Icon name="external" />
        </span>{" "}
        {name.trim() !== "" && <span className="site-place-name">{name.trim()}</span>}{" "}
        {hours && <span className="sheet-info-detail">{hours}</span>}{" "}
        <span className="visually-hidden">{text.sites.directions}</span>
      </a>
    </SiteFactRow>
  );
}
