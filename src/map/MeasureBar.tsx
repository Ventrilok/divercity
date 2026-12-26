import { text } from "../i18n/text";
import { IconButton } from "../ui/IconButton";
import { DepthAndPosition } from "./DepthReadout";
import { MeasureEnds, MeasureFigures } from "./MeasureCard";
import { MeasureSentences } from "./MeasureSentences";
import type { useMeasure } from "./useMeasure";
import type { Reading } from "./useDepthReading";
import "./measure.css";

type Props = {
  /** The depth under the pointer, shown while the points are being chosen. */
  reading: Reading | null;
  measure: ReturnType<typeof useMeasure>;
};

/** The dark card of a measure: what to tap while choosing the points, then what they measure. */
export function MeasureBar({ reading, measure }: Props) {
  const { points, measurement, bottom, finish } = measure;
  return (
    <section
      className="map-card measure-bar"
      data-measured={measurement !== null}
      aria-label={text.measure.label}
    >
      <div className="measure-head">
        {measurement && <MeasureEnds bottom={bottom} />}
        {!measurement && reading && <DepthAndPosition reading={reading} />}
        {/* One region from the first point to the result: a screen reader only hears a region already in the page. */}
        <div aria-live="polite">
          {measurement ? (
            <MeasureSentences measurement={measurement} bottom={bottom} />
          ) : (
            <p>{points ? text.measure.to : text.measure.from}</p>
          )}
        </div>
      </div>
      <IconButton icon="close" name={text.measure.finish} onPress={finish} />
      {measurement && <MeasureFigures measurement={measurement} bottom={bottom} />}
    </section>
  );
}
