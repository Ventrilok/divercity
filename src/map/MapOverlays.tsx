import type { ReactNode } from "react";
import type { ShareStatus } from "../lib/share-or-copy";
import { MapControlSlot } from "./MapControlSlot";
import { TapMarker } from "./TapMarker";
import { PlacementCard } from "./PlacementCard";
import { PlacementPin } from "./PlacementPin";
import { LayersButton } from "./LayersButton";
import { MapFoot } from "./MapFoot";
import { MapTopLeft } from "./MapTopLeft";
import { MeasureBar } from "./MeasureBar";
import { MeasureLine } from "./MeasureLine";
import { MeasureTool } from "./MeasureTool";
import { PlaceShareStatus } from "./PlaceShareStatus";
import type { Reading } from "./pointer-reading";
import type { MapViewName } from "./style";
import type { CentreReading } from "./useCentreReading";
import type { useMeasure } from "./useMeasure";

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
  addButton?: ReactNode;
  filters: ReactNode;
  notice: ReactNode;
  /** A card at the foot of the map, in place of the depth, under a notice. */
  footCard: ReactNode;
  /** How the last place shared from the menu went: it takes the place of the depth while it lasts. */
  shareStatus: ShareStatus;
};

/** The controls drawn over the map: the site, filters and views at the top left, the tools column, the bottom card. */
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
  addButton,
  filters,
  notice,
  footCard,
  shareStatus,
}: Props) {
  return (
    <>
      <TapMarker reading={reading} />
      <MapTopLeft filters={filters} layer={layer} onLayerChange={onLayerChange} />
      <LayersButton />
      {!placing && <MeasureTool measure={measure} onMeasureStart={onMeasureStart} />}
      {addButton && <MapControlSlot>{addButton}</MapControlSlot>}
      <PlaceShareStatus status={shareStatus} />
      {!placing && !measure.active && !shareStatus && (
        <MapFoot notice={notice} card={footCard} reading={reading} />
      )}
      {placing && (
        <>
          <PlacementPin />
          <PlacementCard
            reading={centreReading}
            onConfirm={onPlaceAtCentre}
            onCancel={onPlacingCancel}
          />
        </>
      )}
      {measure.active && measure.points && <MeasureLine points={measure.points} />}
      {measure.active && (
        <MeasureBar
          reading={reading}
          points={measure.points}
          measurement={measure.measurement}
          bottom={measure.bottom}
          onFinish={measure.finish}
        />
      )}
    </>
  );
}
