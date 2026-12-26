import { text } from "../i18n/text";
import { formatBearingDeg, formatDistanceM } from "../lib/format";
import type { Measurement } from "../lib/measure";
import { depthOrDash } from "./depth-or-dash";
import type { BottomReading } from "./useMeasure";

function alongBottomText(bottom: BottomReading | null) {
  if (bottom?.status !== "done") return text.measure.alongBottomReading;
  return bottom.alongBottomM === null
    ? text.measure.alongBottomUnknown
    : text.measure.alongBottom(formatDistanceM(bottom.alongBottomM));
}

export function bearingText({ magneticDeg, returnDeg }: Measurement) {
  return magneticDeg === null || returnDeg === null
    ? text.measure.tooClose
    : text.measure.bearing(formatBearingDeg(magneticDeg), formatBearingDeg(returnDeg));
}

type Props = { measurement: Measurement; bottom: BottomReading | null };

/** The measure in full sentences for screen readers: the card shows only numbers and short labels. */
export function MeasureSentences({ measurement, bottom }: Props) {
  return (
    <div className="visually-hidden">
      <p>{text.measure.flat(formatDistanceM(measurement.flatM))}</p>
      <p>{alongBottomText(bottom)}</p>
      <p>{bearingText(measurement)}</p>
      {bottom?.status === "done" && (
        <p>{text.measure.depths(depthOrDash(bottom.fromDepthM), depthOrDash(bottom.toDepthM))}</p>
      )}
    </div>
  );
}
