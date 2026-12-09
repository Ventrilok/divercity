import type { RefObject } from "react";
import type { MapMouseEvent, MapRef } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import type { MapLayer } from "../lib/map-link";
import type { MapCard } from "./AnchoredCard";
import type { MapMarker } from "./MapMarkers";
import { useCentreReading } from "./useCentreReading";
import { useDepthReading } from "./useDepthReading";
import { useMapClick } from "./useMapClick";
import { useMapFocus, type MapFocus } from "./useMapFocus";
import { useMarkerSelect } from "./useMarkerSelect";
import { useMeasure } from "./useMeasure";
import { usePlacement, type MapPlace } from "./usePlacement";
import type { PinMenu } from "./usePointItems";
import { usePointMenu } from "./usePointMenu";

type Wiring = {
  markers: readonly MapMarker[];
  focus: MapFocus | null;
  onFocused: () => void;
  placing: boolean;
  onMarkerSelect: (id: string) => void;
  onPlace: ((place: MapPlace) => void) | null;
  onPlaceStart: ((point: Wgs84) => void) | null;
  onPlacingCancel: () => void;
  onMapTap: () => void;
  onMeasureStart: () => void;
  pinMenu: PinMenu | null;
  onPinShare: (id: string) => void;
  card: MapCard | null;
};

/** What the map does with a tap, a press, a placement and a measure, and what it reads under the cursor. */
/** `ready` once the map has loaded: before, it can neither move nor be read. */
export function useMapWiring(
  mapRef: RefObject<MapRef | null>,
  wiring: Wiring,
  layer: MapLayer,
  ready: boolean,
) {
  const { markers, focus, placing, onMarkerSelect, onPlace, onPlacingCancel, onMapTap } = wiring;
  const { onPlaceStart, onMeasureStart, pinMenu, onPinShare } = wiring;
  const measure = useMeasure(placing);
  const { reading, readAt } = useDepthReading(placing || measure.active);
  const centreReading = useCentreReading(mapRef, placing && ready);
  const roomBelow = wiring.card !== null && !placing;
  useMapFocus(mapRef, focus, { ready, roomBelow }, wiring.onFocused);
  const { placeAtCentre } = usePlacement(mapRef, { placing, onPlace, onCancel: onPlacingCancel });
  const pressable = !placing && !measure.active;
  const pointMenu = usePointMenu(mapRef, {
    pressable,
    markers,
    layer,
    measure,
    onMeasureStart,
    onPlaceStart,
    pinMenu,
    onPinShare,
  });
  const select = useMarkerSelect(markers, measure, onMarkerSelect);
  // The click a browser may send at the end of a long press on a pin, while it is still held, is not a tap.
  const onSelect = (id: string) => !pointMenu.isHeld() && select(id);
  const mapClick = useMapClick({ placing, measure, readAt, onMapTap });
  // Some browsers end a long press with a click, while the finger's point is still held: it is not a tap.
  const onClick = (event: MapMouseEvent) => {
    if (pointMenu.held) return;
    pointMenu.clearShare();
    mapClick(event);
  };
  return { measure, reading, readAt, centreReading, placeAtCentre, pointMenu, onSelect, onClick };
}
