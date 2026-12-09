import { fr } from "../i18n/fr";
import { wgs84ToLv95 } from "../lib/coords";
import { formatDepthM, formatLv95, formatWgs84 } from "../lib/format";
import type { Reading } from "./pointer-reading";

/** The depth under the pointer, then where it is: in degrees, then in LV95. */
export function DepthReadout({ reading }: { reading: Reading | null }) {
  return (
    <section className="map-card depth-readout" aria-label={fr.readout.label}>
      {reading ? (
        <>
          <p className="number depth-readout-value">
            {reading.depthM === null ? fr.readout.noDepth : formatDepthM(reading.depthM)}
          </p>
          <p className="number">{formatWgs84(reading.point)}</p>
          <p className="number depth-readout-lv95">
            {fr.readout.coordinates} {formatLv95(wgs84ToLv95(reading.point))}
          </p>
        </>
      ) : (
        <p>{fr.readout.hint}</p>
      )}
    </section>
  );
}
