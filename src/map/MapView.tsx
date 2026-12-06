import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import {
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  type MapMouseEvent,
  type MapRef,
} from "react-map-gl/maplibre";
import { fr } from "../i18n/fr";
import type { LinkedView, MapCamera, MapLayer } from "../lib/map-link";
import "./map.css";
import "./setup";
import { DepthReadout } from "./DepthReadout";
import { MapMarkers, type MapMarker } from "./MapMarkers";
import { PlacementBar } from "./PlacementBar";
import { BOUDRY, MAX_ZOOM, MIN_ZOOM } from "./site";
import { useDepthReading } from "./useDepthReading";
import { useLongPress } from "./useLongPress";
import { usePlacement, type MapPlace } from "./usePlacement";
import { useReportedView } from "./useReportedView";
import { ViewSwitcher } from "./ViewSwitcher";

/** A request to centre the map on a point; each new request moves the map, even to the same point. */
type MapFocus = { point: { lat: number; lon: number }; key: number };

type MapViewProps = {
  markers: readonly MapMarker[];
  focus: MapFocus | null;
  onMarkerSelect: (id: string) => void;
  placing: boolean;
  /** `null` for a visitor, who cannot place a pin. */
  onPlace: ((place: MapPlace) => void) | null;
  onPlacingCancel: () => void;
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

const pointOf = (event: MapMouseEvent) => ({ lat: event.lngLat.lat, lon: event.lngLat.lng });

export function MapView({
  markers,
  focus,
  onMarkerSelect,
  placing,
  onPlace,
  onPlacingCancel,
  initialCamera,
  initialLayer,
  onViewChange,
}: MapViewProps) {
  const mapRef = useRef<MapRef>(null);
  const { layer, setLayer, mapProps } = useReportedView(mapRef, initialLayer, onViewChange);
  const { reading, readAt } = useDepthReading(placing);

  useEffect(() => {
    if (focus) mapRef.current?.easeTo({ center: [focus.point.lon, focus.point.lat] });
  }, [focus]);

  const { placeAt, placeAtCentre } = usePlacement(mapRef, {
    placing,
    onPlace,
    onCancel: onPlacingCancel,
  });

  // While placing, a tap does the placing: a long press would only duplicate it.
  const longPress = useLongPress(placing ? null : onPlace);

  return (
    <MapLibreMap
      ref={mapRef}
      initialViewState={initialViewState(initialCamera)}
      {...mapProps}
      minZoom={MIN_ZOOM}
      maxZoom={MAX_ZOOM}
      locale={fr.mapLibre}
      attributionControl={{ compact: false }}
      style={{ position: "absolute", inset: 0 }}
      {...longPress}
      onMouseMove={(event) => readAt(pointOf(event), false)}
      onClick={(event) => (placing ? placeAt(pointOf(event)) : readAt(pointOf(event), true))}
    >
      <NavigationControl position="bottom-right" />
      {reading?.fromTap && (
        <Marker longitude={reading.point.lon} latitude={reading.point.lat}>
          <span className="tap-marker" />
        </Marker>
      )}
      <MapMarkers markers={markers} onSelect={onMarkerSelect} />
      <ViewSwitcher view={layer} onChange={setLayer} />
      {!placing && <DepthReadout reading={reading} />}
      {placing && <PlacementBar onCentre={placeAtCentre} onCancel={onPlacingCancel} />}
    </MapLibreMap>
  );
}
