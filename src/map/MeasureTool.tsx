import { MapControlSlot } from "./MapControlSlot";
import { MeasureButton } from "./MeasureButton";
import type { useMeasure } from "./useMeasure";

type Props = { measure: ReturnType<typeof useMeasure>; onMeasureStart: () => void };

/** The measure button in the tools column: it starts the measure, and ends it when pressed again. */
export function MeasureTool({ measure, onMeasureStart }: Props) {
  const toggle = () => {
    if (measure.active) {
      measure.finish();
      return;
    }
    measure.start();
    onMeasureStart();
  };
  return (
    <MapControlSlot>
      <MeasureButton active={measure.active} onPress={toggle} />
    </MapControlSlot>
  );
}
