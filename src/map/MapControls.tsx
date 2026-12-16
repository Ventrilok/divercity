import { NavigationControl, ScaleControl } from "react-map-gl/maplibre";
import { LocateControl } from "./LocateControl";

/** The zoom buttons and compass, the scale, and the button that finds the diver. */
export function MapControls() {
  return (
    <>
      <NavigationControl position="top-right" />
      <ScaleControl position="bottom-left" unit="metric" maxWidth={70} />
      <LocateControl />
    </>
  );
}
