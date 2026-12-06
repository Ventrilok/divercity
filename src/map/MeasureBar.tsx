import { fr } from "../i18n/fr";
import { formatBearingDeg, formatDepthM, formatDistanceM } from "../lib/format";
import type { Measurement } from "../lib/measure";
import type { BottomReading } from "./useMeasure";
import type { MeasurePoints } from "./measure-points";
import { NumberText } from "./NumberText";
import "./measure.css";

type Props = {
  points: MeasurePoints | null;
  measurement: Measurement | null;
  bottom: BottomReading | null;
  onFinish: () => void;
};

const depthText = (depthM: number | null) =>
  depthM === null ? fr.measure.noDepth : formatDepthM(depthM);

function alongBottomText(bottom: BottomReading | null) {
  if (bottom?.status !== "done") return fr.measure.alongBottomReading;
  return bottom.alongBottomM === null
    ? fr.measure.alongBottomUnknown
    : fr.measure.alongBottom(formatDistanceM(bottom.alongBottomM));
}

function bearingText({ magneticDeg, returnDeg }: Measurement) {
  return magneticDeg === null || returnDeg === null
    ? fr.measure.tooClose
    : fr.measure.bearing(formatBearingDeg(magneticDeg), formatBearingDeg(returnDeg));
}

export function MeasureBar({ points, measurement, bottom, onFinish }: Props) {
  return (
    <section className="map-card measure-bar" aria-label={fr.measure.label}>
      <div aria-live="polite">
        {measurement ? (
          <>
            <p>
              <NumberText text={fr.measure.flat(formatDistanceM(measurement.flatM))} />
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
                  text={fr.measure.depths(depthText(bottom.fromDepthM), depthText(bottom.toDepthM))}
                />
              </p>
            )}
            <p>{fr.measure.again}</p>
          </>
        ) : (
          <p>{points ? fr.measure.to : fr.measure.from}</p>
        )}
      </div>
      <button type="button" className="button-primary" onClick={onFinish}>
        {fr.measure.finish}
      </button>
    </section>
  );
}
