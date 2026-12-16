import { fr } from "../i18n/fr";
import { formatDepthM } from "../lib/format";
import { formatPosition } from "../lib/position-format";
import type { Reading } from "./useDepthReading";

/** The depth under the pointer, then where it is: in WGS 84 decimal. */
export function DepthReadout({ reading }: { reading: Reading | null }) {
  return (
    <section className="map-card depth-readout" aria-label={fr.readout.label}>
      {reading ? (
        <>
          <p className="number depth-readout-value">
            {reading.depthM === null ? fr.readout.noDepth : formatDepthM(reading.depthM)}
          </p>
          <p className="number depth-readout-position">
            <span className="visually-hidden">{`${fr.position.label} `}</span>
            {formatPosition(reading.point)}
          </p>
        </>
      ) : (
        <p>{fr.readout.hint}</p>
      )}
    </section>
  );
}
