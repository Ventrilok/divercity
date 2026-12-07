import type { RefObject } from "react";
import type { MapMouseEvent, MapRef } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import type { MapMarker } from "./MapMarkers";
import type { MenuItem } from "./MapMenu";
import { useCentreReading } from "./useCentreReading";
import { useDepthReading } from "./useDepthReading";
import { useMapClick } from "./useMapClick";
import { useMapFocus, type MapFocus } from "./useMapFocus";
import { useMapMenu } from "./useMapMenu";
import { useMarkerSelect } from "./useMarkerSelect";
import { useMeasure } from "./useMeasure";
import { usePlacement, type MapPlace } from "./usePlacement";
import { usePressMenu } from "./usePressMenu";

type Wiring = {
  markers: readonly MapMarker[];
  focus: MapFocus | null;
  placing: boolean;
  onMarkerSelect: (id: string) => void;
  onPlace: ((place: MapPlace) => void) | null;
  onPlacingCancel: () => void;
  onMapTap: () => void;
};

/** What the map does with a tap, a press, a placement and a measure, and what it reads under the cursor. */
export function useMapWiring(
  mapRef: RefObject<MapRef | null>,
  wiring: Wiring,
  pointItems: (point: Wgs84) => readonly MenuItem[],
) {
  const { markers, focus, placing, onMarkerSelect, onPlace, onPlacingCancel, onMapTap } = wiring;
  const measure = useMeasure(placing);
  const { reading, readAt } = useDepthReading(placing || measure.active);
  const centreReading = useCentreReading(mapRef, placing);
  useMapFocus(mapRef, focus);
  const { placeAtCentre } = usePlacement(mapRef, { placing, onPlace, onCancel: onPlacingCancel });
  const pressable = !placing && !measure.active;
  const menu = useMapMenu();
  const press = usePressMenu(menu.open, pressable);
  const request = menu.request;
  const items = request ? pointItems(request.target.point) : [];
  // A placement or a measure takes the map over, and a menu with nothing to offer is never drawn.
  if (request && (!pressable || items.length === 0)) menu.close();
  // The pressed point is marked from the moment a finger holds it until the menu closes.
  const asked = request?.target.kind === "point" ? request.target.point : null;
  const point = press.held ?? asked;
  const onSelect = useMarkerSelect(markers, measure, onMarkerSelect);
  const mapClick = useMapClick({ placing, measure, readAt, onMapTap });
  // Some browsers end a long press with a click, while the finger's point is still held: it is not a tap.
  const onClick = (event: MapMouseEvent) => {
    if (!press.held) mapClick(event);
  };
  const shown = { request, items, point, close: menu.close };
  return {
    measure,
    reading,
    readAt,
    centreReading,
    placeAtCentre,
    press,
    menu: shown,
    onSelect,
    onClick,
  };
}
