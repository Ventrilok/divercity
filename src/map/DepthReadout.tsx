import { fr } from "../i18n/fr";
import { wgs84ToLv95 } from "../lib/coords";
import { formatDepthM, formatLv95 } from "../lib/format";
import type { Reading } from "./pointer-reading";

export function DepthReadout({ reading }: { reading: Reading | null }) {
  return (
    <section className="depth-readout" aria-label={fr.readout.label}>
      {reading ? (
        <>
          <p>
            {fr.readout.depth}{" "}
            {reading.depthM === null ? fr.readout.noDepth : formatDepthM(reading.depthM)}
          </p>
          <p>
            {fr.readout.coordinates} {formatLv95(wgs84ToLv95(reading.point))}
          </p>
        </>
      ) : (
        <p>{fr.readout.hint}</p>
      )}
    </section>
  );
}
