import { useEffect, type ReactNode, type RefObject } from "react";
import type { MapMouseEvent, MapRef } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import type { MapLayer } from "../lib/map-link";
import type { MapCard } from "./AnchoredCard";
import type { MapMarker } from "./MapMarkers";
import { useCentreReading, type MapFollow } from "./useCentreReading";
import { useDepthReading } from "./useDepthReading";
import { useMapClick } from "./useMapClick";
import { useMapFocus, type MapFocus } from "./useMapFocus";
import { useMarkerSelect } from "./useMarkerSelect";
import { useMeasure } from "./useMeasure";
import type { PinMenu } from "./usePointItems";
import { usePointMenu } from "./usePointMenu";

type Wiring = {
  markers: readonly MapMarker[];
  focus: MapFocus | null;
  onFocused: () => void;
  follow: MapFollow | null;
  onMarkerSelect: (id: string) => void;
  onPlaceStart: ((point: Wgs84) => void) | null;
  onMapTap: () => void;
  onMeasureStart: () => void;
  measureFrom: Wgs84 | null;
  onMeasuredFrom: () => void;
  pinMenu: PinMenu | null;
  onPinShare: (id: string) => void;
  card: MapCard | null;
  footCard: ReactNode;
};

/** What the map does with a tap, a press, a point following it and a measure, and what it reads under the cursor. */
/** `ready` once the map has loaded: before, it can neither move nor be read. */
export function useMapWiring(
  mapRef: RefObject<MapRef | null>,
  wiring: Wiring,
  layer: MapLayer,
  ready: boolean,
) {
  const { markers, focus, follow, onMarkerSelect, onMapTap } = wiring;
  const { onPlaceStart, onMeasureStart, pinMenu, onPinShare } = wiring;
  const placing = follow !== null;
  const measure = useMeasure(placing);
  const { reading, readAt } = useDepthReading(placing || measure.active);
  useCentreReading(mapRef, follow, ready);
  const roomBelow = wiring.card !== null && !placing;
  const footCard = Boolean(wiring.footCard);
  useMapFocus(mapRef, focus, { ready, roomBelow, footCard }, wiring.onFocused);
  // The map goes to a chosen pin or site: a measure under way ends.
  useEffect(() => {
    if (focus) measure.finish();
  }, [focus]);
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
  const { measureFrom, onMeasuredFrom } = wiring;
  useEffect(() => {
    if (!measureFrom) return;
    pointMenu.measureFrom(measureFrom);
    onMeasuredFrom();
    // Only a new request starts a measure: the menu's actions change at each render.
  }, [measureFrom]);
  const select = useMarkerSelect(markers, measure, onMarkerSelect);
  // The click a browser may send at the end of a long press on a pin, while it is still held, is not a tap.
  const onSelect = (id: string) => !pointMenu.isHeld() && select(id);
  const panTo = (point: Wgs84) => mapRef.current?.easeTo({ center: [point.lon, point.lat] });
  const mapClick = useMapClick({ placing, measure, readAt, onMapTap, panTo });
  // Some browsers end a long press with a click, while the finger's point is still held: it is not a tap.
  const onClick = (event: MapMouseEvent) => {
    if (pointMenu.held) return;
    pointMenu.clearShare();
    mapClick(event);
  };
  return { measure, reading, readAt, pointMenu, onSelect, onClick };
}
