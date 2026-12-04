import "maplibre-gl/dist/maplibre-gl.css";
import { useMemo, useState } from "react";
import {
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  type MapMouseEvent,
} from "react-map-gl/maplibre";
import "./map.css";
import "./setup";
import { readBoudryDepth } from "./boudry-depth";
import { DepthReadout } from "./DepthReadout";
import { createPointerReading, type Reading } from "./pointer-reading";
import { BOUDRY, MAX_ZOOM, MIN_ZOOM } from "./site";
import { mapStyle } from "./style";

export function MapView() {
  // Built once: a new object at each render would make the map recompute its style.
  const style = useMemo(() => mapStyle(window.location.origin), []);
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
      <DepthReadout reading={reading} />
    </MapLibreMap>
  );
}
