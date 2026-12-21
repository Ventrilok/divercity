import { OriginMarker } from "./OriginMarker";
import { PlacementPin } from "./PlacementPin";
import type { MapFollow } from "./useCentreReading";
import "./placement.css";

/**
 * The mark fixed at the centre of the map: a pin whose tip is on the point, or a ring on a site's entry. A moved pin's
 * old spot stays marked.
 */
export function CentreMark({ follow }: { follow: MapFollow }) {
  if (follow.mark !== "pin") return <span className="site-pick-centre" aria-hidden="true" />;
  return (
    <>
      {follow.origin && <OriginMarker point={follow.origin} />}
      <PlacementPin />
    </>
  );
}
