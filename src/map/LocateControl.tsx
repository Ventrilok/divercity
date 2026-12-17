import { useEffect, useState } from "react";
import { Marker, useMap } from "react-map-gl/maplibre";
import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import { createLocateButton } from "./locate-button";
import { SILENT_MOVE } from "./silent-move";
import "./locate.css";

// Close enough to see the diver among the pins, without zooming out of a view that is already closer.
const MIN_ZOOM_ON_POSITION = 15;
// Indoors or under a weak signal a phone can search for minutes: past this the diver is told to try outside.
const LOCATE_TIMEOUT_MS = 15_000;

/**
 * One press centres the map once on the diver and shows a dot there; nothing follows him afterwards.
 * The position stays in this component: it is neither stored nor sent anywhere.
 */
export function LocateControl() {
  const { current: map } = useMap();
  const [position, setPosition] = useState<Wgs84 | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  // Each mount makes its own control: React StrictMode mounts twice, and a control left from the first mount
  // would put a second button on the map.
  useEffect(() => {
    if (!map) return;
    const locate = () => {
      if (!("geolocation" in navigator)) {
        setMessage("refused");
        return;
      }
      button.setSearching(true);
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          button.setSearching(false);
          const here = { lat: coords.latitude, lon: coords.longitude };
          setMessage(null);
          setPosition(here);
          const zoom = Math.max(map.getZoom(), MIN_ZOOM_ON_POSITION);
          map.flyTo({ center: [here.lon, here.lat], zoom }, SILENT_MOVE);
        },
        (error) => {
          button.setSearching(false);
          setMessage(error.code === error.PERMISSION_DENIED ? "refused" : "not-found");
        },
        { enableHighAccuracy: true, timeout: LOCATE_TIMEOUT_MS },
      );
    };
    // Like MapLibre's own controls, its tooltip follows a new language at the next page load.
    const button = createLocateButton(text.mapLibre["GeolocateControl.FindMyLocation"], locate);
    map.addControl(button.control, "top-right");
    return () => {
      if (map.hasControl(button.control)) map.removeControl(button.control);
    };
  }, [map]);

  return (
    <>
      {position && (
        <Marker longitude={position.lon} latitude={position.lat} style={{ pointerEvents: "none" }}>
          <div className="maplibregl-user-location-dot" />
        </Marker>
      )}
      {message && <LocateMessage message={message} onDismiss={() => setMessage(null)} />}
    </>
  );
}

type Message = "refused" | "not-found";

function LocateMessage({ message, onDismiss }: { message: Message; onDismiss: () => void }) {
  return (
    <div className="locate-message" role="alert">
      <p>{message === "refused" ? text.locate.unavailable : text.locate.notFound}</p>
      <button type="button" onClick={onDismiss}>
        {text.locate.dismiss}
      </button>
    </div>
  );
}
