import { Marker } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import "./site-marker.css";

export type MapSite = { id: string; name: string; entry: Wgs84 };

type SiteMarkersProps = {
  sites: readonly MapSite[];
  onSelect: (id: string) => void;
  /** While a point follows the map: the labels stay in sight, but the keyboard passes them by. */
  inert: boolean;
};

// The dot's centre, 10 px from the label's left edge, sits on the entry point.
const DOT_OFFSET: [number, number] = [-10, 0];

/** Each site's name, at every zoom, in a label whose dot marks the entry point. */
export function SiteMarkers({ sites, onSelect, inert }: SiteMarkersProps) {
  return sites.map(({ id, name, entry }) => (
    <Marker
      key={id}
      anchor="left"
      offset={DOT_OFFSET}
      longitude={entry.lon}
      latitude={entry.lat}
      onClick={(event) => {
        // The click must not reach the map, which would read the depth there or close the card.
        event.originalEvent.stopPropagation();
        onSelect(id);
      }}
    >
      <button
        type="button"
        className="site-marker"
        aria-label={name}
        data-site-id={id}
        inert={inert}
      >
        <span className="site-marker-pill">
          <span className="site-marker-dot" />
          <span className="site-marker-name">{name}</span>
        </span>
      </button>
    </Marker>
  ));
}
