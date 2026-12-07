import type { ReactNode } from "react";
import { DepthReadout } from "./DepthReadout";
import type { Reading } from "./pointer-reading";

/** The foot of the map when nothing else holds it: a notice for the diver, else the depth under the pointer. */
export function MapFoot({ notice, reading }: { notice: ReactNode; reading: Reading | null }) {
  if (notice) return <div className="map-card">{notice}</div>;
  return <DepthReadout reading={reading} />;
}
