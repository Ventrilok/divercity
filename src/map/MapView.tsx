import "maplibre-gl/dist/maplibre-gl.css";
import { useMemo, useState } from "react";
import {
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  type MapMouseEvent,
} from "react-map-gl/maplibre";
import { fr } from "../i18n/fr";
import "./map.css";
import "./setup";
import { readBoudryDepth } from "./boudry-depth";
import { DepthReadout } from "./DepthReadout";
import { MapMarkers, type MapMarker } from "./MapMarkers";
import { createPointerReading, type Reading } from "./pointer-reading";
import { BOUDRY, MAX_ZOOM, MIN_ZOOM } from "./site";
import { mapStyle, type MapViewName } from "./style";
import { ViewSwitcher } from "./ViewSwitcher";

type MapViewProps = {
  markers: readonly MapMarker[];
  onMarkerSelect: (id: string) => void;
};

export function MapView({ markers, onMarkerSelect }: MapViewProps) {
  const [view, setView] = useState<MapViewName>("bathymetry");
  // Rebuilt only when the view changes: a new object at each render would make the map recompute its style.
  const style = useMemo(() => mapStyle(view, window.location.origin), [view]);
  const [reading, setReading] = useState<Reading | null>(null);
  const [readAt] = useState(() => createPointerReading(readBoudryDepth, setReading));

  const pointOf = (event: MapMouseEvent) => ({ lat: event.lngLat.lat, lon: event.lngLat.lng });

  return (
    <MapLibreMap
      initialViewState={{
        longitude: BOUDRY.center.lon,
        latitude: BOUDRY.center.lat,
        zoom: BOUDRY.zoom,
      }}
      minZoom={MIN_ZOOM}
      maxZoom={MAX_ZOOM}
      mapStyle={style}
      locale={fr.mapLibre}
      attributionControl={{ compact: false }}
      style={{ position: "absolute", inset: 0 }}
      onMouseMove={(event) => readAt(pointOf(event), false)}
      onClick={(event) => readAt(pointOf(event), true)}
    >
      <NavigationControl position="bottom-right" />
      {reading?.fromTap && (
        <Marker longitude={reading.point.lon} latitude={reading.point.lat}>
          <span className="tap-marker" />
        </Marker>
      )}
      <MapMarkers markers={markers} onSelect={onMarkerSelect} />
      <ViewSwitcher view={view} onChange={setView} />
      <DepthReadout reading={reading} />
    </MapLibreMap>
  );
}
