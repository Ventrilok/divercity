import "maplibre-gl/dist/maplibre-gl.css";
import { useRef } from "react";
import {
  Map as MapLibreMap,
  NavigationControl,
  type MapMouseEvent,
  type MapRef,
} from "react-map-gl/maplibre";
import { fr } from "../i18n/fr";
import type { Wgs84 } from "../lib/coords";
import type { LinkedView, MapCamera, MapLayer } from "../lib/map-link";
import "./map.css";
import "./setup";
import { LocateControl } from "./LocateControl";
import { MapMarkers, type MapMarker } from "./MapMarkers";
import { MapOverlays } from "./MapOverlays";
import { BOUDRY, MAX_ZOOM, MIN_ZOOM } from "./site";
import { useDepthReading } from "./useDepthReading";
import { useMapClick } from "./useMapClick";
import { useMapFocus, type MapFocus } from "./useMapFocus";
import { useCentreReading } from "./useCentreReading";
import { useMarkerSelect } from "./useMarkerSelect";
import { useMeasure } from "./useMeasure";
import { usePlacement, type MapPlace } from "./usePlacement";
import { usePlaceStart } from "./usePlaceStart";
import { useReportedView } from "./useReportedView";

type MapViewProps = {
  markers: readonly MapMarker[];
  focus: MapFocus | null;
  onMarkerSelect: (id: string) => void;
  placing: boolean;
  /** `null` for a visitor, who cannot place a pin. */
  onPlace: ((place: MapPlace) => void) | null;
  /** `null` for a visitor. A long press or right click at a point starts a placement there. */
  onPlaceStart: ((point: Wgs84) => void) | null;
  onPlacingCancel: () => void;
  /** Called when the diver starts measuring, so the owner can clear the map of what covers it. */
  onMeasureStart: () => void;
  /** The view a link named, or `null` for the default view of the site. */
  initialCamera: MapCamera | null;
  initialLayer: MapLayer;
  /** Called after each move and each basemap change. */
  onViewChange: (view: LinkedView) => void;
};

function initialViewState(camera: MapCamera | null) {
  const { lat, lon, zoom } = camera ?? { ...BOUDRY.center, zoom: BOUDRY.zoom };
  return { longitude: lon, latitude: lat, zoom };
}

const MAP_OPTIONS = {
  minZoom: MIN_ZOOM,
  maxZoom: MAX_ZOOM,
  locale: fr.mapLibre,
  attributionControl: { compact: false },
  style: { position: "absolute", inset: 0 },
} as const;

const pointOf = (event: MapMouseEvent) => ({ lat: event.lngLat.lat, lon: event.lngLat.lng });

export function MapView({
  markers,
  focus,
  onMarkerSelect,
  placing,
  onPlace,
  onPlaceStart,
  onPlacingCancel,
  onMeasureStart,
  initialCamera,
  initialLayer,
  onViewChange,
}: MapViewProps) {
  const mapRef = useRef<MapRef>(null);
  const { layer, setLayer, mapProps } = useReportedView(mapRef, initialLayer, onViewChange);
  const measure = useMeasure(placing);
  const { reading, readAt } = useDepthReading(placing || measure.active);
  const centreReading = useCentreReading(mapRef, placing);
  useMapFocus(mapRef, focus);
  const { placeAtCentre } = usePlacement(mapRef, { placing, onPlace, onCancel: onPlacingCancel });
  const onSelect = useMarkerSelect(markers, measure, onMarkerSelect);
  const onClick = useMapClick({ placing, measure, readAt });

  return (
    <MapLibreMap
      ref={mapRef}
      initialViewState={initialViewState(initialCamera)}
      {...mapProps}
      {...MAP_OPTIONS}
      {...usePlaceStart(onPlaceStart, !placing && !measure.active)}
      onMouseMove={(event) => readAt(pointOf(event), false)}
      onClick={onClick}
      doubleClickZoom={!measure.active}
    >
      <NavigationControl position="bottom-right" />
      <LocateControl />
      <MapMarkers markers={markers} onSelect={onSelect} />
      <MapOverlays
        layer={layer}
        onLayerChange={setLayer}
        placing={placing}
        measure={measure}
        onMeasureStart={onMeasureStart}
        reading={reading}
        centreReading={centreReading}
        onPlaceAtCentre={placeAtCentre}
        onPlacingCancel={onPlacingCancel}
      />
    </MapLibreMap>
  );
}
