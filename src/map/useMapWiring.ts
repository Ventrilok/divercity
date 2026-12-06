import type { RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import type { MapMarker } from "./MapMarkers";
import { useCentreReading } from "./useCentreReading";
import { useDepthReading } from "./useDepthReading";
import { useMapClick } from "./useMapClick";
import { useMapFocus, type MapFocus } from "./useMapFocus";
import { useMarkerSelect } from "./useMarkerSelect";
import { useMeasure } from "./useMeasure";
import { usePlaceStart } from "./usePlaceStart";
import { usePlacement, type MapPlace } from "./usePlacement";

type Wiring = {
  markers: readonly MapMarker[];
  focus: MapFocus | null;
  placing: boolean;
  onMarkerSelect: (id: string) => void;
  onPlace: ((place: MapPlace) => void) | null;
  onPlaceStart: ((point: Wgs84) => void) | null;
  onPlacingCancel: () => void;
  onMapTap: () => void;
};

/** What the map does with a tap, a press, a placement and a measure, and what it reads under the cursor. */
export function useMapWiring(mapRef: RefObject<MapRef | null>, wiring: Wiring) {
  const { markers, focus, placing, onMarkerSelect, onPlace, onPlaceStart, onPlacingCancel } =
    wiring;
  const { onMapTap } = wiring;
  const measure = useMeasure(placing);
  const { reading, readAt } = useDepthReading(placing || measure.active);
  const centreReading = useCentreReading(mapRef, placing);
  useMapFocus(mapRef, focus);
  const { placeAtCentre } = usePlacement(mapRef, { placing, onPlace, onCancel: onPlacingCancel });
  const press = usePlaceStart(onPlaceStart, !placing && !measure.active);
  const onSelect = useMarkerSelect(markers, measure, onMarkerSelect);
  const onClick = useMapClick({ placing, measure, readAt, onMapTap });
  return { measure, reading, readAt, centreReading, placeAtCentre, press, onSelect, onClick };
}
