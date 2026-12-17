import { useCoordinateFormat } from "../i18n/coordinate-format";
import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import { formatPosition } from "../lib/position-format";

/** A sheet's position box. */
export function PositionFact({ point }: { point: Wgs84 }) {
  const format = useCoordinateFormat();
  return (
    <div className="pin-fact">
      <span className="pin-label">{text.position.label}</span>
      <span className="pin-fact-position number">{formatPosition(point, format)}</span>
    </div>
  );
}
