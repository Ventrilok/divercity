import { Marker } from "react-map-gl/maplibre";
import { PlacementCard } from "./PlacementCard";
import { PlacementPin } from "./PlacementPin";
import { DepthReadout } from "./DepthReadout";
import { MeasureBar } from "./MeasureBar";
import { MeasureLine } from "./MeasureLine";
import { MeasureTool } from "./MeasureTool";
import type { Reading } from "./pointer-reading";
import type { MapViewName } from "./style";
import type { CentreReading } from "./useCentreReading";
import type { useMeasure } from "./useMeasure";
import { ViewSwitcher } from "./ViewSwitcher";

type Props = {
  layer: MapViewName;
  onLayerChange: (layer: MapViewName) => void;
  placing: boolean;
  measure: ReturnType<typeof useMeasure>;
  reading: Reading | null;
  centreReading: CentreReading | null;
  onPlaceAtCentre: () => void;
  onPlacingCancel: () => void;
  onMeasureStart: () => void;
};

function TapMarker({ reading }: { reading: Reading | null }) {
  if (!reading?.fromTap) return null;
  return (
    <Marker longitude={reading.point.lon} latitude={reading.point.lat}>
      <span className="tap-marker" />
    </Marker>
  );
}

/** The controls drawn over the map: the view switcher, the tools column and the bottom card. */
export function MapOverlays({
  layer,
  onLayerChange,
  placing,
  measure,
  reading,
  centreReading,
  onPlaceAtCentre,
  onPlacingCancel,
  onMeasureStart,
}: Props) {
  return (
    <>
      <TapMarker reading={reading} />
      <ViewSwitcher view={layer} onChange={onLayerChange} />
      {!placing && <MeasureTool measure={measure} onMeasureStart={onMeasureStart} />}
      {!placing && !measure.active && <DepthReadout reading={reading} />}
      {placing && <PlacementPin />}
      {placing && (
        <PlacementCard
          reading={centreReading}
          onConfirm={onPlaceAtCentre}
          onCancel={onPlacingCancel}
        />
      )}
      {measure.active && measure.points && <MeasureLine points={measure.points} />}
      {measure.active && (
        <MeasureBar
          points={measure.points}
          measurement={measure.measurement}
          bottom={measure.bottom}
          onFinish={measure.finish}
        />
      )}
    </>
  );
}
