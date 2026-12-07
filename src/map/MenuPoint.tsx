import { Marker } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import "./map-menu.css";

/** The mark of the point a menu is about: under a held finger, then as long as the menu is open. Every press goes through it to the map. */
export function MenuPoint({ point }: { point: Wgs84 }) {
  return (
    <Marker longitude={point.lon} latitude={point.lat} style={{ pointerEvents: "none" }}>
      <span className="menu-point" />
    </Marker>
  );
}
