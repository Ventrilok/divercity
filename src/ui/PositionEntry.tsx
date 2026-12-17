import { useLayoutEffect, useRef, useState } from "react";
import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import { parsePosition } from "../lib/parse-position";

type Props = {
  id: string;
  point: Wgs84;
  /** The point as text. */
  shown: string;
  onPoint: (point: Wgs84) => void;
  /** Why the point under the mark cannot be saved: shown under the field, which keeps the form from being sent. */
  problem?: string | null;
};

/**
 * The position as a field. What the diver types, in any format, is read on Enter or on leaving the field: a
 * position goes to `onPoint`, anything else stays in the field with a message under it, and keeps the form it is in
 * from being sent. The field shows the point again once it moves.
 */
export function PositionEntry({ id, point, shown, onPoint, problem = null }: Props) {
  const [typed, setTyped] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);
  const [lastPoint, setLastPoint] = useState(point);
  if (point !== lastPoint) {
    setLastPoint(point);
    setTyped(null);
    setRefused(false);
  }
  const field = useRef<HTMLInputElement>(null);
  // Refused, the field is invalid for its form: the click on « Enregistrer » that left it saves nothing, and the
  // browser brings the diver back to it. Set before that click arrives, in the update the leaving made. A refused
  // position is announced at once; a problem of the point politely, as it changes while the map moves.
  const message = refused ? text.position.unknown : problem;
  useLayoutEffect(() => field.current?.setCustomValidity(message ?? ""), [message]);

  const read = () => {
    if (typed === null) return;
    const found = parsePosition(typed);
    setRefused(found === null);
    if (!found) return;
    setTyped(null);
    onPoint(found);
  };

  return (
    <>
      <input
        ref={field}
        id={id}
        type="text"
        className="position-value number"
        value={typed ?? shown}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={message !== null}
        aria-describedby={message === null ? undefined : `${id}-message`}
        // Selected whole, the position gives way to the one the diver types or pastes.
        onFocus={(event) => event.target.select()}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={read}
        onKeyDown={(event) => {
          // Enter reads the position; in a pin's form it must not save the pin as well.
          if (event.key !== "Enter") return;
          event.preventDefault();
          read();
        }}
      />
      {message !== null && (
        <p id={`${id}-message`} role={refused ? "alert" : "status"} className="position-error">
          {message}
        </p>
      )}
    </>
  );
}
