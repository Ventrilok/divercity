import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  type MapMouseEvent,
  type MapRef,
} from "react-map-gl/maplibre";
import { fr } from "../i18n/fr";
import "./map.css";
import "./setup";
import { DepthReadout } from "./DepthReadout";
import { MapMarkers, type MapMarker } from "./MapMarkers";
import { PlacementBar } from "./PlacementBar";
import { BOUDRY, MAX_ZOOM, MIN_ZOOM } from "./site";
import { mapStyle, type MapViewName } from "./style";
import { useDepthReading } from "./useDepthReading";
import { useLongPress } from "./useLongPress";
import { usePlacement, type MapPlace } from "./usePlacement";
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
};

const INITIAL_VIEW = {
  longitude: BOUDRY.center.lon,
  latitude: BOUDRY.center.lat,
  zoom: BOUDRY.zoom,
};

export function MapView({
  markers,
  focus,
  onMarkerSelect,
  placing,
  onPlace,
  onPlacingCancel,
}: MapViewProps) {
  const mapRef = useRef<MapRef>(null);
  const [view, setView] = useState<MapViewName>("bathymetry");
  // Rebuilt only when the view changes: a new object at each render would make the map recompute its style.
  const style = useMemo(() => mapStyle(view, window.location.origin), [view]);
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

  const pointOf = (event: MapMouseEvent) => ({ lat: event.lngLat.lat, lon: event.lngLat.lng });

  return (
    <MapLibreMap
      ref={mapRef}
      initialViewState={INITIAL_VIEW}
      minZoom={MIN_ZOOM}
      maxZoom={MAX_ZOOM}
      mapStyle={style}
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
      <ViewSwitcher view={view} onChange={setView} />
      {!placing && <DepthReadout reading={reading} />}
      {placing && <PlacementBar onCentre={placeAtCentre} onCancel={onPlacingCancel} />}
    </MapLibreMap>
  );
}
