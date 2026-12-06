import { fr } from "../i18n/fr";
import { formatBearingDeg, formatDepthM, formatDistanceM } from "../lib/format";
import type { Measurement } from "../lib/measure";
import type { BottomReading } from "./useMeasure";
import type { MeasurePoints } from "./measure-points";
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

export function MeasureBar({ points, measurement, bottom, onFinish }: Props) {
  return (
    <section className="map-card measure-bar" aria-label={fr.measure.label}>
      <div aria-live="polite">
        {measurement ? (
          <>
            <p>{fr.measure.flat(formatDistanceM(measurement.flatM))}</p>
            <p>{alongBottomText(bottom)}</p>
            <p>
              {measurement.magneticDeg === null || measurement.returnDeg === null
                ? fr.measure.tooClose
                : fr.measure.bearing(
                    formatBearingDeg(measurement.magneticDeg),
                    formatBearingDeg(measurement.returnDeg),
                  )}
            </p>
            {bottom?.status === "done" && (
              <p>{fr.measure.depths(depthText(bottom.fromDepthM), depthText(bottom.toDepthM))}</p>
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
