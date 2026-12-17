import { Marker, useMap } from "react-map-gl/maplibre";
import { text } from "../i18n/text";
import { zoomToSplit, type PinGroup } from "../lib/pin-groups";
import type { MapMarker } from "./MapMarkers";
import { GROUP_RADIUS_PX } from "./usePinGroups";
import "./group-marker.css";

type GroupMarkersProps = {
  groups: readonly PinGroup<MapMarker>[];
  /** While a point follows the map: the groups stay in sight, but the keyboard passes them by. */
  inert: boolean;
};

/** Pins that would overlap on screen, as one round marker with their count; a tap zooms in until they come apart. */
export function GroupMarkers({ groups, inert }: GroupMarkersProps) {
  const { current: map } = useMap();
  return groups.map(({ point, members }) => (
    <Marker
      key={members.map(({ id }) => id).join(" ")}
      longitude={point.lon}
      latitude={point.lat}
      onClick={(event) => {
        // The click must not reach the map, which would read the depth there or close the card.
        event.originalEvent.stopPropagation();
        if (!map) return;
        const zoom = zoomToSplit(members, map.getZoom(), GROUP_RADIUS_PX);
        map.easeTo({ center: [point.lon, point.lat], zoom });
      }}
    >
      <button
        type="button"
        className="pin-group"
        inert={inert}
        aria-label={text.map.group(members.length)}
        // A pin let go into a group gives the keyboard to the group (see focusMarker).
        data-pin-ids={members.map(({ id }) => id).join(" ")}
      >
        <span className="pin-group-disc">{members.length}</span>
      </button>
    </Marker>
  ));
}
