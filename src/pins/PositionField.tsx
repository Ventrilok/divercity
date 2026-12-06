import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";
import { wgs84ToLv95, type Wgs84 } from "../lib/coords";
import { formatLv95 } from "../lib/format";

export type MoveControl = {
  /** Changes each time focus must come back to the button. */
  focusKey: number;
  onStart: () => void;
  /** Called once the button took the focus: the request is spent. */
  onFocused: () => void;
};

type Props = { point: Wgs84; move: MoveControl };

export function PositionField({ point, move: { focusKey, onStart, onFocused } }: Props) {
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (focusKey === 0 || !button.current) return;
    button.current.focus();
    onFocused();
  }, [focusKey, onFocused]);

  return (
    <p>
      <span className="pin-label">{fr.editor.position}</span>
      <span className="number">{formatLv95(wgs84ToLv95(point))}</span>
      <button type="button" ref={button} className="pin-move" onClick={onStart}>
        {fr.editor.move}
      </button>
    </p>
  );
}
