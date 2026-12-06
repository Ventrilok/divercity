import { Marker } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import { NEW_PIN_COLOR } from "../lib/pin-look";
import { PinShape } from "./PinShape";

/** The pin dropped under a held finger: it shows the press was understood, and goes at release or if the finger pans. */
export function DroppedPin({ point }: { point: Wgs84 }) {
  return (
    <Marker longitude={point.lon} latitude={point.lat} anchor="bottom">
      <span className="dropped-pin">
        <PinShape color={NEW_PIN_COLOR} icon="plus" />
      </span>
    </Marker>
  );
}
