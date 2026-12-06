import { Marker } from "react-map-gl/maplibre";
import type { Reading } from "./pointer-reading";

/** The dot where a tap on the map was read. */
export function TapMarker({ reading }: { reading: Reading | null }) {
  if (!reading?.fromTap) return null;
  return (
    <Marker longitude={reading.point.lon} latitude={reading.point.lat}>
      <span className="tap-marker" />
    </Marker>
  );
}
