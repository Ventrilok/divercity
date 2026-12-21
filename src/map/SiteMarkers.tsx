import { Marker } from "react-map-gl/maplibre";
import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import { directionsUrl } from "../lib/directions";
import { placePreview } from "./place-preview";
import { SitePreview, type SiteFacts } from "./SitePreview";
import "./site-marker.css";

/** `facts` for the card under the pointer; without them, no card. */
export type MapSite = { id: string; name: string; entry: Wgs84; facts?: SiteFacts };

type SiteMarkersProps = {
  sites: readonly MapSite[];
  /** In the far view, how many shown pins each site holds; `null` in the near view, where the pins show. */
  counts: ReadonlyMap<string, number> | null;
  /** The site whose card, sheet or form shows. */
  chosenId: string | null;
  onSelect: (id: string) => void;
  /** While a point follows the map: the labels stay in sight, but the keyboard passes them by. */
  inert: boolean;
  /** The card's link icon: shares the site. */
  onShare: (site: MapSite) => void;
};

const onCardIcons = (target: EventTarget | null) =>
  target instanceof Element && target.closest(".pin-preview-actions") !== null;

/** A press on the label or its card opens the site; the card's icons do their own thing. */
const pressOn =
  (id: string, onSelect: (id: string) => void) => (event: { originalEvent: MouseEvent }) => {
    // The click must not reach the map, which would read the depth there or close the card.
    event.originalEvent.stopPropagation();
    if (!onCardIcons(event.originalEvent.target)) onSelect(id);
  };

// The dot's centre, 10 px from the label's left edge, sits on the entry point.
const DOT_OFFSET: [number, number] = [-10, 0];

/**
 * Each site's name, at every zoom, in a label whose dot marks the entry point; in the far view, followed by its count
 * of shown pins, if any.
 */
export function SiteMarkers({
  sites,
  counts,
  chosenId,
  onSelect,
  inert,
  onShare,
}: SiteMarkersProps) {
  return sites.map((site) => {
    const { id, name, entry, facts } = site;
    const count = counts?.get(id);
    return (
      <Marker
        key={id}
        anchor="left"
        offset={DOT_OFFSET}
        // As a chosen pin: no neighbour covers it.
        style={{ zIndex: id === chosenId ? 1 : 0 }}
        longitude={entry.lon}
        latitude={entry.lat}
        onClick={pressOn(id, onSelect)}
      >
        <span className="pin-marker-wrap" onPointerEnter={placePreview} onFocus={placePreview}>
          <button
            type="button"
            className="site-marker"
            aria-label={count === undefined ? name : `${name}, ${text.sites.pinCount(count)}`}
            data-site-id={id}
            data-selected={id === chosenId}
            inert={inert}
          >
            <span className="site-marker-pill">
              <span className="site-marker-dot" />
              <span className="site-marker-name">{name}</span>
              {count !== undefined && <span className="site-marker-count">· {count}</span>}
            </span>
          </button>
          {facts && !inert && (
            <SitePreview
              name={name}
              {...facts}
              directions={directionsUrl(entry)}
              onShare={() => onShare(site)}
            />
          )}
        </span>
      </Marker>
    );
  });
}
