import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";
import { formatBearingDeg, formatDistanceM } from "../lib/format";
import type { Measurement } from "../lib/measure";
import type { BottomReading } from "./useMeasure";
import { DepthReadout } from "./DepthReadout";
import { depthOrDash } from "./depth-or-dash";
import type { MeasurePoints } from "./measure-points";
import type { Reading } from "./useDepthReading";
import { NumberText } from "./NumberText";
import "./measure.css";

type Props = {
  /** The depth under the pointer, shown beside the measure from 1024 px. */
  reading: Reading | null;
  points: MeasurePoints | null;
  measurement: Measurement | null;
  bottom: BottomReading | null;
  onFinish: () => void;
};

function alongBottomText(bottom: BottomReading | null) {
  if (bottom?.status !== "done") return text.measure.alongBottomReading;
  return bottom.alongBottomM === null
    ? text.measure.alongBottomUnknown
    : text.measure.alongBottom(formatDistanceM(bottom.alongBottomM));
}

function bearingText({ magneticDeg, returnDeg }: Measurement) {
  return magneticDeg === null || returnDeg === null
    ? text.measure.tooClose
    : text.measure.bearing(formatBearingDeg(magneticDeg), formatBearingDeg(returnDeg));
}

export function MeasureBar({ reading, points, measurement, bottom, onFinish }: Props) {
  return (
    <div className="map-card map-bar">
      <DepthReadout reading={reading} />
      <MeasureFigures
        points={points}
        measurement={measurement}
        bottom={bottom}
        onFinish={onFinish}
      />
    </div>
  );
}

function MeasureFigures({ points, measurement, bottom, onFinish }: Omit<Props, "reading">) {
  return (
    <section className="map-card measure-bar" aria-label={text.measure.label}>
      <div aria-live="polite">
        {measurement ? (
          <>
            <p>
              <NumberText text={text.measure.flat(formatDistanceM(measurement.flatM))} />
            </p>
            <p>
              <NumberText text={alongBottomText(bottom)} />
            </p>
            <p>
              <NumberText text={bearingText(measurement)} />
            </p>
            {bottom?.status === "done" && (
              <p>
                <NumberText
                  text={text.measure.depths(
                    depthOrDash(bottom.fromDepthM),
                    depthOrDash(bottom.toDepthM),
                  )}
                />
              </p>
            )}
            <p>{text.measure.again}</p>
          </>
        ) : (
          <p>{points ? text.measure.to : text.measure.from}</p>
        )}
      </div>
      <button type="button" className="button-secondary measure-finish" onClick={onFinish}>
        <Icon name="close" />
        {text.measure.finish}
      </button>
    </section>
  );
}
