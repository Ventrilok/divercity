import { fr } from "../i18n/fr";
import { formatBearingDeg, formatDistanceM } from "../lib/format";
import type { Measurement } from "../lib/measure";
import type { MeasurePoints } from "./measure-points";
import "./measure.css";

type Props = {
  points: MeasurePoints | null;
  measurement: Measurement | null;
  onFinish: () => void;
};

export function MeasureBar({ points, measurement, onFinish }: Props) {
  return (
    <section className="measure-bar" aria-label={fr.measure.label}>
      <div aria-live="polite">
        {measurement ? (
          <>
            <p>{fr.measure.flat(formatDistanceM(measurement.flatM))}</p>
            <p>
              {measurement.magneticDeg === null || measurement.returnDeg === null
                ? fr.measure.tooClose
                : fr.measure.bearing(
                    formatBearingDeg(measurement.magneticDeg),
                    formatBearingDeg(measurement.returnDeg),
                  )}
            </p>
            <p>{fr.measure.again}</p>
          </>
        ) : (
          <p>{points ? fr.measure.to : fr.measure.from}</p>
        )}
      </div>
      <button type="button" onClick={onFinish}>
        {fr.measure.finish}
      </button>
    </section>
  );
}
