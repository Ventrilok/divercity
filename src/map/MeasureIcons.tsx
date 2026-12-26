import { useEffect, useState, type ReactNode } from "react";
import { useMap } from "react-map-gl/maplibre";

function MeasureIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 28 28"
      width="28"
      height="28"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

/** The water seen from above it, and a straight way. */
export const SurfaceIcon = () => (
  <MeasureIcon>
    <path d="M3 9c2.7 0 2.7-3 5.5-3s2.7 3 5.5 3 2.7-3 5.5-3 2.7 3 5.5 3" />
    <path d="M4 19h20M7 16l-3 3 3 3M21 16l3 3-3 3" />
  </MeasureIcon>
);

/** The water, and the slopes of the bottom under it. */
export const BottomIcon = () => (
  <MeasureIcon>
    <path d="M3 5c2.7 0 2.7-3 5.5-3s2.7 3 5.5 3 2.7-3 5.5-3 2.7 3 5.5 3" opacity="0.5" />
    <path d="M3 13c5 0 5 9 10 7s5-6 7-3 3 7 5 7" />
  </MeasureIcon>
);

/** How far the map is turned, followed while it turns. */
function useMapBearingDeg(): number {
  const { current: map } = useMap();
  const [bearingDeg, setBearingDeg] = useState(() => map?.getBearing() ?? 0);
  useEffect(() => {
    if (!map) return;
    const read = () => setBearingDeg(map.getBearing());
    map.on("rotate", read);
    return () => void map.off("rotate", read);
  }, [map]);
  return bearingDeg;
}

/** From the true bearing, not the magnetic one: the arrow is parallel to the line drawn on the map. */
export function HeadingArrow({ trueDeg }: { trueDeg: number }) {
  const turnDeg = trueDeg - useMapBearingDeg();
  return (
    <MeasureIcon>
      <g transform={`rotate(${turnDeg} 14 14)`}>
        <circle cx="14" cy="14" r="12.5" opacity="0.45" />
        <path d="M14 5l5 15-5-3.5-5 3.5z" fill="currentColor" />
      </g>
    </MeasureIcon>
  );
}
