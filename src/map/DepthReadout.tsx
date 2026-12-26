import { useCoordinateFormat } from "../i18n/coordinate-format";
import { text } from "../i18n/text";
import { formatPosition } from "../lib/position-format";
import { depthOrDash } from "./depth-or-dash";
import type { Reading } from "./useDepthReading";

/** The depth, then where it is: in the format the diver chose. */
export function DepthAndPosition({ reading }: { reading: Reading }) {
  const format = useCoordinateFormat();
  return (
    <>
      <p className="number depth-readout-value">{depthOrDash(reading.depthM)}</p>
      <p className="number depth-readout-position">
        <span className="visually-hidden">{`${text.position.label} `}</span>
        {formatPosition(reading.point, format)}
      </p>
    </>
  );
}

/** The depth under the pointer. */
export function DepthReadout({ reading }: { reading: Reading | null }) {
  return (
    <section className="map-card depth-readout" aria-label={text.readout.label}>
      {reading ? <DepthAndPosition reading={reading} /> : <p>{text.readout.hint}</p>}
    </section>
  );
}
