import { useRef } from "react";
import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import { isInSwitzerland } from "../lib/switzerland";
import { Icon } from "../ui/Icon";
import { PlaceRow } from "./PlaceRow";
import { PlacesSource } from "./PlacesSource";
import type { NearbyPlaces } from "./useNearbyPlaces";

const SWISS_NUMBERS = ["144", "1414"] as const;
const OTHER_NUMBERS = ["112"] as const;

/** The numbers to call from the site. They depend on nothing read from the database. */
function Calls({ point }: { point: Wgs84 }) {
  const { services } = text.sites.emergency;
  const numbers = isInSwitzerland(point) ? SWISS_NUMBERS : OTHER_NUMBERS;
  return (
    <div className="site-calls">
      {numbers.map((number) => (
        <a key={number} className="site-call" href={`tel:${number}`}>
          <Icon name="phone" />
          <span>
            <span className="site-call-number">{number}</span> {services[number]}
          </span>
        </a>
      ))}
    </div>
  );
}

/** Says that the places near the site could not be read, and offers to read them again. */
function PlacesUnread({ nearby }: { nearby: NearbyPlaces }) {
  const box = useRef<HTMLDivElement>(null);
  const failed = nearby.status === "failed";
  const retry = () => {
    // The button goes while the places are read: the keyboard stays here rather than back at the top of the page.
    box.current?.focus();
    nearby.retry();
  };
  return (
    <div ref={box} tabIndex={-1} className="site-places-unread">
      {/* Always there, so that a screen reader hears what it comes to say. */}
      <p role="status">{failed && text.sites.places.unread}</p>
      {failed && (
        <button type="button" className="pins-retry" onClick={retry}>
          {text.pins.retry}
        </button>
      )}
    </div>
  );
}

/** « En cas d'accident »: the numbers to call, then the nearest defibrillator. */
export function SiteEmergency({ point, nearby }: { point: Wgs84; nearby: NearbyPlaces }) {
  const { places } = nearby;
  const defibrillator = places.find(({ kind }) => kind === "defibrillator");
  return (
    <section className="sheet-section">
      <h4>{text.sites.emergency.title}</h4>
      <Calls point={point} />
      {defibrillator && (
        <ul className="sheet-info sheet-card site-defibrillator">
          <PlaceRow place={defibrillator} />
        </ul>
      )}
      {/* With another place, « Y aller » gives the source for all of them. */}
      {defibrillator && places.length === 1 && <PlacesSource places={places} />}
      <PlacesUnread nearby={nearby} />
    </section>
  );
}
