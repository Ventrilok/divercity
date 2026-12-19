import type { ReactNode } from "react";
import type { ShareStatus } from "../lib/share-or-copy";
import { CentreMark } from "./CentreMark";
import { MapControlSlot } from "./MapControlSlot";
import { TapMarker } from "./TapMarker";
import { LayersButton } from "./LayersButton";
import { MapFoot } from "./MapFoot";
import { MapTopLeft } from "./MapTopLeft";
import { MeasureBar } from "./MeasureBar";
import { MeasureLine } from "./MeasureLine";
import { MeasureTool } from "./MeasureTool";
import { PlaceShareStatus } from "./PlaceShareStatus";
import type { Reading } from "./useDepthReading";
import type { MapLayer } from "../lib/map-link";
import type { MapFollow } from "./useCentreReading";
import type { useMeasure } from "./useMeasure";

type Props = {
  layer: MapLayer;
  onLayerChange: (layer: MapLayer) => void;
  /** The mark fixed at the centre while a point follows the map. */
  mark: MapFollow["mark"] | null;
  measure: ReturnType<typeof useMeasure>;
  reading: Reading | null;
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
  mark,
  measure,
  reading,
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
      {/* While a point follows, a phone's map is short under the open form: fewer tools keep the credit clear. */}
      {!mark && (
        <>
          <LayersButton />
          <MeasureTool measure={measure} onMeasureStart={onMeasureStart} />
        </>
      )}
      {addButton && <MapControlSlot>{addButton}</MapControlSlot>}
      <PlaceShareStatus status={shareStatus} />
      {/* While a point follows, only a notice shows there, such as the request to finish the form. */}
      {(!mark || notice) && !measure.active && !shareStatus && (
        <MapFoot notice={notice} card={footCard} reading={reading} />
      )}
      {mark && <CentreMark mark={mark} />}
      {measure.points && <MeasureLine points={measure.points} />}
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
