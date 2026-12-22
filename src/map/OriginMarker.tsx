import { Marker } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";

/** Where a moved pin stood: a grey drop in dashes, so the diver sees how far it has come. Not a control. */
export function OriginMarker({ point }: { point: Wgs84 }) {
  return (
    <Marker anchor="bottom" longitude={point.lon} latitude={point.lat}>
      <svg className="origin-marker" viewBox="0 0 26 34" aria-hidden="true">
        <path
          d="M13 34C13 34 2 20 2 13A11 11 0 0 1 24 13C24 20 13 34 13 34Z"
          strokeWidth="2.5"
          strokeDasharray="4 3"
          strokeLinejoin="round"
        />
      </svg>
    </Marker>
  );
}
