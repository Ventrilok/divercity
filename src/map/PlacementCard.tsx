import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";
import { wgs84ToLv95 } from "../lib/coords";
import { formatDepthM, formatLv95 } from "../lib/format";
import "./placement.css";
import type { CentreReading } from "./useCentreReading";

type Props = {
  reading: CentreReading | null;
  onConfirm: () => void;
  onCancel: () => void;
};

const depthText = (depthM: number | null) =>
  depthM === null ? fr.readout.noDepth : formatDepthM(depthM);

/** What lies under the fixed pin, and the two ways out of the placement. */
export function PlacementCard({ reading, onConfirm, onCancel }: Props) {
  const confirm = useRef<HTMLButtonElement>(null);

  // The keyboard lands on the one action that needs no pointer.
  useEffect(() => {
    confirm.current?.focus();
  }, []);

  return (
    <section className="map-card placement-card" aria-label={fr.placement.label}>
      <p>{fr.placement.prompt}</p>
      {reading && (
        <>
          {/* The line keeps its height while the read is under way, so the card does not jump. */}
          <p>
            {reading.depthM === undefined ? (
              "\u00a0"
            ) : (
              <>
                {fr.readout.depth} <span className="number">{depthText(reading.depthM)}</span>
              </>
            )}
          </p>
          <p>
            {fr.readout.coordinates}{" "}
            <span className="number">{formatLv95(wgs84ToLv95(reading.point))}</span>
          </p>
        </>
      )}
      <div className="placement-actions">
        <button type="button" className="button-secondary" onClick={onCancel}>
          {fr.placement.cancel}
        </button>
        <button type="button" className="button-primary" ref={confirm} onClick={onConfirm}>
          {fr.placement.confirm}
        </button>
      </div>
    </section>
  );
}
