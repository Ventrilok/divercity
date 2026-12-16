import { PlacementPin } from "./PlacementPin";
import type { MapFollow } from "./useCentreReading";
import "./placement.css";

/** The mark fixed at the centre of the map: a pin whose tip is on the point, or a ring on a site's entry. */
export function CentreMark({ mark }: { mark: MapFollow["mark"] }) {
  if (mark === "pin") return <PlacementPin />;
  return <span className="site-pick-centre" aria-hidden="true" />;
}
