import { useId, type ReactNode } from "react";
import { useCoordinateFormat } from "../i18n/coordinate-format";
import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import { formatPosition } from "../lib/position-format";
import { PositionEntry } from "./PositionEntry";
import "./position-line.css";

type Props = {
  point: Wgs84;
  /** While the point can move: gets a typed position, to bring under the mark. `null`: the position is text. */
  onPoint: ((point: Wgs84) => void) | null;
  /** After the position, such as « Déplacer ». */
  children?: ReactNode;
  /** Why the point cannot be saved, while it is a field. */
  problem?: string | null;
};

/**
 * The « Coordonnées » line of a pin's form and of a site's card: the position as text or, while the point can
 * move, as a field.
 */
export function PositionLine({ point, onPoint, children, problem }: Props) {
  const field = useId();
  const shown = formatPosition(point, useCoordinateFormat());
  return (
    <div className="position-line">
      <div className="position-head">
        {onPoint ? (
          <label htmlFor={field} className="position-label">
            {text.position.label}
          </label>
        ) : (
          <span className="position-label">{text.position.label}</span>
        )}
      </div>
      {/* The text gives way to the field in the same place, so a button after it keeps the keyboard. */}
      <div className="position-row">
        {onPoint ? (
          <PositionEntry
            id={field}
            point={point}
            shown={shown}
            onPoint={onPoint}
            problem={problem}
          />
        ) : (
          <span className="position-value number">{shown}</span>
        )}
        {children}
      </div>
    </div>
  );
}
