import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import { PositionLine } from "./PositionLine";

/** « Déplacer » starts a saved point's move; « Annuler le déplacement » puts it back. */
export type MoveControl = { onStart: () => void; onCancel: () => void };

/** What the position of a pin's or a site's form does. */
export type PositionControl = {
  /** The point follows the map, under the mark at its centre. */
  following: boolean;
  /** For a saved point; `null` for a new one, whose point always follows the map. */
  move: MoveControl | null;
  /** A position typed while the point follows the map: the map brings it under the mark. */
  onPoint: (point: Wgs84) => void;
};

/**
 * `hint` says, while the point follows the map, how to bring it under the mark; `problem`, why the point under it
 * cannot be saved.
 */
type Props = PositionControl & { point: Wgs84; hint: string; problem?: string | null };

export function PositionField({ point, following, move, onPoint, hint, problem }: Props) {
  return (
    <>
      <PositionLine point={point} onPoint={following ? onPoint : null} problem={problem}>
        {move && (
          // One button that changes its words, so the keyboard stays on it.
          <button
            type="button"
            className="pin-move"
            onClick={following ? move.onCancel : move.onStart}
          >
            {following ? text.editor.moveCancel : text.editor.move}
          </button>
        )}
      </PositionLine>
      {following && <p className="pin-follow">{hint}</p>}
    </>
  );
}
