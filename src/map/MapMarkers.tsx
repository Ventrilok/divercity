import { Marker } from "react-map-gl/maplibre";
import type { PinIcon } from "../lib/pin-look";
import { PinShape } from "./PinShape";

export type MapMarker = {
  id: string;
  siteId: string;
  point: { lat: number; lon: number };
  color: string;
  icon: PinIcon;
  name: string;
  label: string;
  selected: boolean;
};

type MapMarkersProps = {
  markers: readonly MapMarker[];
  onSelect: (id: string) => void;
  namesShown: boolean;
  /** While a point follows the map: the markers stay in sight, but the keyboard passes them by. */
  inert: boolean;
};

export function MapMarkers({ markers, onSelect, namesShown, inert }: MapMarkersProps) {
  return markers.map(({ id, point, color, icon, name, label, selected }) => (
    <Marker
      key={id}
      anchor="bottom"
      // Markers stack in the order they were added: lift the chosen one so a neighbour cannot cover its label.
      style={{ zIndex: selected ? 1 : 0 }}
      longitude={point.lon}
      latitude={point.lat}
      onClick={(event) => {
        // The click must not reach the map, which would read the depth there.
        event.originalEvent.stopPropagation();
        onSelect(id);
      }}
    >
      <button
        type="button"
        className="pin-marker"
        inert={inert}
        aria-label={label}
        data-selected={selected}
        // A press on the marker asks for the menu of its pin rather than of the map under it.
        data-pin-id={id}
      >
        <PinShape color={color} icon={icon} selected={selected} />
        {(selected || namesShown) && <span className="pin-marker-name">{name}</span>}
      </button>
    </Marker>
  ));
}
