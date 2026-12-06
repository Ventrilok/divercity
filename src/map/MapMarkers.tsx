import { Marker } from "react-map-gl/maplibre";

export type MapMarker = {
  id: string;
  point: { lat: number; lon: number };
  color: string;
  name: string;
  label: string;
  selected: boolean;
};

type MapMarkersProps = {
  markers: readonly MapMarker[];
  onSelect: (id: string) => void;
};

export function MapMarkers({ markers, onSelect }: MapMarkersProps) {
  return markers.map(({ id, point, color, name, label, selected }) => (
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
      <button type="button" className="pin-marker" aria-label={label} data-selected={selected}>
        <svg className="pin-marker-shape" viewBox="0 0 26 34" aria-hidden="true">
          <path
            d="M13 33C13 33 2 20 2 13A11 11 0 0 1 24 13C24 20 13 33 13 33Z"
            fill={color}
            stroke="#fff"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
        {selected && <span className="pin-marker-name">{name}</span>}
      </button>
    </Marker>
  ));
}
