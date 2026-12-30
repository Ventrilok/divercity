import { useEffect, type ReactNode, type RefObject } from "react";
import type { MapMouseEvent, MapRef } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import type { MapLayer } from "../lib/map-link";
import type { MapMarker } from "./MapMarkers";
import { useCentreReading, type MapFollow } from "./useCentreReading";
import { useDepthReading, type ReadingUse } from "./useDepthReading";
import { useEscape } from "./useEscape";
import { useMapClick } from "./useMapClick";
import { useMapFocus, type MapFocus } from "./useMapFocus";
import { useMarkerSelect } from "./useMarkerSelect";
import { useMeasure } from "./useMeasure";
import type { PinMenu } from "./usePointItems";
import { usePointMenu } from "./usePointMenu";
import { useShownPlace, type ShownPlace } from "./useShownPlace";

type Wiring = {
  markers: readonly MapMarker[];
  focus: MapFocus | null;
  onFocused: () => void;
  shown: ShownPlace | null;
  onEscape: (() => void) | null;
  follow: MapFollow | null;
  onMarkerSelect: (id: string) => void;
  onPlaceStart: ((point: Wgs84) => void) | null;
  onMapTap: () => void;
  onMeasureStart: () => void;
  measureFrom: Wgs84 | null;
  onMeasuredFrom: () => void;
  pinMenu: PinMenu | null;
  onPinShare: (id: string) => void;
  footCard: ReactNode;
};

/** `chosen` once the point to read is settled: placing a pin, or a measure that has both its ends. */
function readingUse(chosen: boolean, measuring: boolean): ReadingUse {
  if (chosen) return "none";
  return measuring ? "measure" : "label";
}

/** What the map does with a tap, a press, a point following it and a measure, and what it reads under the cursor. */
/** `ready` once the map has loaded: before, it can neither move nor be read. */
export function useMapWiring(
  mapRef: RefObject<MapRef | null>,
  wiring: Wiring,
  layer: MapLayer,
  ready: boolean,
) {
  const { markers, focus, follow, shown, onMarkerSelect, onMapTap } = wiring;
  const placing = follow !== null;
  const measure = useMeasure(placing || focus, markers);
  useEscape(measure.active ? measure.finish : wiring.onEscape);
  const chosen = placing || measure.measurement !== null;
  const { reading, readAt } = useDepthReading(readingUse(chosen, measure.active));
  useCentreReading(mapRef, follow, ready);
  const footCard = Boolean(wiring.footCard);
  useShownPlace(mapRef, shown, { following: placing, ready });
  // After it: a request starts from the map's new size, and its move takes the place of the slide.
  const marker = placing ? null : (shown?.marker ?? null);
  useMapFocus(mapRef, focus, { ready, footCard, marker }, wiring.onFocused);
  const pressable = !placing && !measure.active;
  const pointMenu = usePointMenu(mapRef, { ...wiring, pressable, layer, measure });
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
  // What a pin's marker and its card do.
  const markerActions = {
    onSelect,
    inert: placing,
    onMeasure: pointMenu.measureFrom,
    // As in the pin's menu, so an open form is never lost.
    onEdit: wiring.pinMenu?.onEdit ?? null,
    onShare: pointMenu.sharePin,
  };
  return { measure, reading, readAt, pointMenu, markerActions, onClick };
}
