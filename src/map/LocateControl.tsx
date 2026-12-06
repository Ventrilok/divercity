import { useState } from "react";
import { GeolocateControl } from "react-map-gl/maplibre";
import { fr } from "../i18n/fr";
import "./locate.css";

/** The position stays in the control: it is neither stored nor sent anywhere. */
export function LocateControl() {
  const [refused, setRefused] = useState(false);

  return (
    <>
      <GeolocateControl
        position="bottom-right"
        trackUserLocation
        positionOptions={{ enableHighAccuracy: true }}
        onError={() => setRefused(true)}
        onGeolocate={() => setRefused(false)}
      />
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
