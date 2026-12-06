import { useEffect, useState } from "react";
import { Marker, useMap } from "react-map-gl/maplibre";
import { fr } from "../i18n/fr";
import type { Wgs84 } from "../lib/coords";
import { createLocateButton } from "./locate-button";
import { SILENT_MOVE } from "./silent-move";
import "./locate.css";

// Close enough to see the diver among the pins, without zooming out of a view that is already closer.
const MIN_ZOOM_ON_POSITION = 15;

/**
 * One press centres the map once on the diver and shows a dot there; nothing follows him afterwards.
 * The position stays in this component: it is neither stored nor sent anywhere.
 */
export function LocateControl() {
  const { current: map } = useMap();
  const [position, setPosition] = useState<Wgs84 | null>(null);
  const [refused, setRefused] = useState(false);

  // Each mount makes its own control: React StrictMode mounts twice, and a control left from the first mount
  // would put a second button on the map.
  useEffect(() => {
    if (!map) return;
    const locate = () => {
      if (!("geolocation" in navigator)) {
        setRefused(true);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          const here = { lat: coords.latitude, lon: coords.longitude };
          setRefused(false);
          setPosition(here);
          const zoom = Math.max(map.getZoom(), MIN_ZOOM_ON_POSITION);
          map.flyTo({ center: [here.lon, here.lat], zoom }, SILENT_MOVE);
        },
        () => setRefused(true),
        { enableHighAccuracy: true },
      );
    };
    const control = createLocateButton(fr.mapLibre["GeolocateControl.FindMyLocation"], locate);
    map.addControl(control, "bottom-right");
    return () => {
      if (map.hasControl(control)) map.removeControl(control);
    };
  }, [map]);

  return (
    <>
      {position && (
        <Marker longitude={position.lon} latitude={position.lat} style={{ pointerEvents: "none" }}>
          <div className="maplibregl-user-location-dot" />
        </Marker>
      )}
      {refused && (
        <div className="locate-message" role="alert">
          <p>{fr.locate.unavailable}</p>
          <button type="button" onClick={() => setRefused(false)}>
            {fr.locate.dismiss}
          </button>
        </div>
      )}
    </>
  );
}
