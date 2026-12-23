import { Marker, useMap } from "react-map-gl/maplibre";
import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import { zoomToStartSplit, type PinGroup } from "../lib/pin-groups";
import { NEAR_FROM_ZOOM } from "./site";
import type { MapSite } from "./SiteMarkers";
import { SITE_GROUP_RADIUS_PX } from "./usePinGroups";
import "./site-marker.css";

type SiteGroupMarkersProps = {
  groups: readonly PinGroup<{ site: MapSite; point: Wgs84; selected: boolean }>[];
  /** How many shown pins each site holds. */
  counts: ReadonlyMap<string, number>;
  /** While a point follows the map: the groups stay in sight, but the keyboard passes them by. */
  inert: boolean;
};

/**
 * Nearby sites as one label, with how many they are and their count of shown pins, if any; a tap zooms in until the
 * first one comes away, so the others stay near the centre.
 */
export function SiteGroupMarkers({ groups, counts, inert }: SiteGroupMarkersProps) {
  const { current: map } = useMap();
  return groups.map(({ point, members }) => {
    const ids = members.map(({ site }) => site.id);
    const pins = ids.reduce((sum, id) => sum + (counts.get(id) ?? 0), 0);
    return (
      <Marker
        key={ids.join(" ")}
        longitude={point.lon}
        latitude={point.lat}
        onClick={(event) => {
          // The click must not reach the map, which would read the depth there or close the card.
          event.originalEvent.stopPropagation();
          if (!map) return;
          const split = zoomToStartSplit(members, map.getZoom(), SITE_GROUP_RADIUS_PX);
          map.easeTo({ center: [point.lon, point.lat], zoom: Math.min(NEAR_FROM_ZOOM, split) });
        }}
      >
        <button
          type="button"
          className="site-marker site-group"
          inert={inert}
          aria-label={text.sites.groupLabel(ids.length, pins)}
          // A site let go into a group gives the keyboard to the group (see focusSiteMarker).
          data-site-ids={ids.join(" ")}
        >
          <span className="site-marker-pill">
            <span>{text.sites.group(ids.length)}</span>
            {pins > 0 && <span className="site-marker-count">· {pins}</span>}
          </span>
        </button>
      </Marker>
    );
  });
}
