import { text } from "../i18n/text";
import { formatPosition } from "../lib/position-format";
import { depthOrDash } from "./depth-or-dash";
import type { Reading } from "./useDepthReading";

/** The depth under the pointer, then where it is: in WGS 84 decimal. */
export function DepthReadout({ reading }: { reading: Reading | null }) {
  return (
    <section className="map-card depth-readout" aria-label={text.readout.label}>
      {reading ? (
        <>
          <p className="number depth-readout-value">{depthOrDash(reading.depthM)}</p>
          <p className="number depth-readout-position">
            <span className="visually-hidden">{`${text.position.label} `}</span>
            {formatPosition(reading.point)}
          </p>
        </>
      ) : (
        <p>{text.readout.hint}</p>
      )}
    </section>
  );
}
