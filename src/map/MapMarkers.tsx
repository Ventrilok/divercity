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
      anchor="center"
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
        <span className="pin-marker-dot" style={{ background: color }} />
        {selected && <span className="pin-marker-name">{name}</span>}
      </button>
    </Marker>
  ));
}
