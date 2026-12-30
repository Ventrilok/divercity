import { Marker } from "react-map-gl/maplibre";
import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import type { PinIcon } from "../lib/pin-look";
import type { PinSighting } from "../ui/pin-sighting";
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
  /** The same as a number, for a measure from or to the pin. */
  depthM: number | null;
  /** The name of the pin's site; `null` until the sites are read. */
  place: string | null;
  note: string;
  sighting: PinSighting;
  selected: boolean;
};

type MapMarkersProps = {
  markers: readonly MapMarker[];
  onSelect: (id: string) => void;
  namesShown: boolean;
  /** While a point follows the map: the markers stay in sight, but the keyboard passes them by. */
  inert: boolean;
  /** The card's icons. */
  onMeasure: (point: Wgs84) => void;
  /** `null` for a visitor. */
  onEdit: ((id: string) => void) | null;
  onShare: (id: string) => void;
};

const onCardIcons = (target: EventTarget | null) =>
  target instanceof Element && target.closest(".pin-preview-actions") !== null;

export function MapMarkers({ markers, onSelect, namesShown, inert, ...card }: MapMarkersProps) {
  const { onEdit } = card;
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
        // The card's icons do their own thing; a press elsewhere on the card or on the drop opens the pin.
        if (!onCardIcons(event.originalEvent.target)) onSelect(id);
      }}
    >
      <span className="pin-marker-wrap" onPointerEnter={placePreview} onFocus={placePreview}>
        <button
          type="button"
          className="pin-marker"
          inert={inert}
          aria-label={label}
          // A screen reader hears the depth and the sightings too, which the card shows.
          aria-describedby={`pin-depth-${id}`}
          data-selected={selected}
          // A press on the marker asks for the menu of its pin rather than of the map under it.
          data-pin-id={id}
        >
          <PinShape color={color} icon={icon} selected={selected} />
          {(selected || namesShown) && <span className="pin-marker-name">{name}</span>}
          <span id={`pin-depth-${id}`} className="visually-hidden">
            {preview.kind} · {preview.depth ?? text.pins.noDepth}
            {preview.sighting.badge && ` · ${preview.sighting.badge.lines.join(" ")}`}
          </span>
        </button>
        {!inert && (
          <PinPreview
            color={color}
            icon={icon}
            name={name}
            {...preview}
            onMeasure={() => card.onMeasure(point)}
            onEdit={onEdit && (() => onEdit(id))}
            onShare={() => card.onShare(id)}
          />
        )}
      </span>
    </Marker>
  ));
}
