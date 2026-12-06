import { GeolocateControl } from "maplibre-gl";
import { useEffect, useState } from "react";
import { useMap } from "react-map-gl/maplibre";
import { fr } from "../i18n/fr";
import "./locate.css";

/** The position stays in the control: it is neither stored nor sent anywhere. */
export function LocateControl() {
  const { current: map } = useMap();
  const [refused, setRefused] = useState(false);

  // Each mount makes its own control. react-map-gl's component reuses one control across the double mount of
  // React StrictMode, and MapLibre then wires the button twice: two clicks cancel each other and no error shows.
  useEffect(() => {
    if (!map) return;
    const control = new GeolocateControl({
      trackUserLocation: true,
      positionOptions: { enableHighAccuracy: true },
    });
    control.on("error", () => setRefused(true));
    control.on("geolocate", () => setRefused(false));
    map.addControl(control, "bottom-right");
    return () => {
      map.removeControl(control);
    };
  }, [map]);

  if (!refused) return null;
  return (
    <div className="locate-message" role="alert">
      <p>{fr.locate.unavailable}</p>
      <button type="button" onClick={() => setRefused(false)}>
        {fr.locate.dismiss}
      </button>
    </div>
  );
}
