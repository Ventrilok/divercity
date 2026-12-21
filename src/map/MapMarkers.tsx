import { Marker } from "react-map-gl/maplibre";
import { text } from "../i18n/text";
import type { PinIcon } from "../lib/pin-look";
import { placePreview } from "./place-preview";
import { PinPreview } from "./PinPreview";
import { PinShape } from "./PinShape";

export type MapMarker = {
  id: string;
  siteId: string;
  point: { lat: number; lon: number };
  color: string;
  icon: PinIcon;
  name: string;
  label: string;
  kind: string;
  depth: string | null;
  /** The name of the pin's site; `null` until the sites are read. */
  place: string | null;
  depthSource: keyof typeof text.depthSources | null;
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
  return markers.map(({ id, point, color, icon, name, label, selected, ...preview }) => (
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
        // A screen reader hears the depth too, which the preview shows.
        aria-describedby={`pin-depth-${id}`}
        data-selected={selected}
        // A press on the marker asks for the menu of its pin rather than of the map under it.
        data-pin-id={id}
        onPointerEnter={placePreview}
        onFocus={placePreview}
      >
        <PinShape color={color} icon={icon} selected={selected} />
        {(selected || namesShown) && <span className="pin-marker-name">{name}</span>}
        <span id={`pin-depth-${id}`} className="visually-hidden">
          {preview.kind} · {preview.depth ?? text.pins.noDepth}
        </span>
        <PinPreview color={color} icon={icon} name={name} {...preview} />
      </button>
    </Marker>
  ));
}
