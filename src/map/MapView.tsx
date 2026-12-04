import "maplibre-gl/dist/maplibre-gl.css";
import { useMemo } from "react";
import { Map as MapLibreMap, NavigationControl } from "react-map-gl/maplibre";
import "./setup";
import { BOUDRY, MAX_ZOOM, MIN_ZOOM } from "./site";
import { mapStyle } from "./style";

export function MapView() {
  // Built once: a new object at each render would make the map recompute its style.
  const style = useMemo(() => mapStyle(window.location.origin), []);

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
    >
      <NavigationControl position="bottom-right" />
    </MapLibreMap>
  );
}
