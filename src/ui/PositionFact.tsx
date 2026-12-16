import { fr } from "../i18n/fr";
import type { Wgs84 } from "../lib/coords";
import { formatPosition } from "../lib/position-format";

/** A sheet's position box. */
export function PositionFact({ point }: { point: Wgs84 }) {
  return (
    <div className="pin-fact">
      <span className="pin-label">{fr.position.label}</span>
      <span className="pin-fact-position number">{formatPosition(point)}</span>
    </div>
  );
}
