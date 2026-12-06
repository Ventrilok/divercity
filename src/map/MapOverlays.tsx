import { Marker } from "react-map-gl/maplibre";
import { PlacementBar } from "./PlacementBar";
import { DepthReadout } from "./DepthReadout";
import type { Reading } from "./pointer-reading";
import type { MapViewName } from "./style";
import { ViewSwitcher } from "./ViewSwitcher";

type Props = {
  layer: MapViewName;
  onLayerChange: (layer: MapViewName) => void;
  placing: boolean;
  reading: Reading | null;
  onPlaceAtCentre: () => void;
  onPlacingCancel: () => void;
};

/** The controls drawn over the map: the view switcher, the bottom-left corner and the bars. */
export function MapOverlays({
  layer,
  onLayerChange,
  placing,
  reading,
  onPlaceAtCentre,
  onPlacingCancel,
}: Props) {
  return (
    <>
      {reading?.fromTap && (
        <Marker longitude={reading.point.lon} latitude={reading.point.lat}>
          <span className="tap-marker" />
        </Marker>
      )}
      <ViewSwitcher view={layer} onChange={onLayerChange} />
      {!placing && (
        <div className="map-corner">
          <DepthReadout reading={reading} />
        </div>
      )}
      {placing && <PlacementBar onCentre={onPlaceAtCentre} onCancel={onPlacingCancel} />}
    </>
  );
}
