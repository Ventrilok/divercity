import { useEffect, useId, useRef, type ReactNode } from "react";
import { text } from "../i18n/text";
import { Icon } from "./Icon";
import "./sheet.css";
import "./summary.css";

type Props = {
  /** Above the name, such as a pin's type. */
  kind: ReactNode;
  name: string;
  /** Under the name: a pin's site, a site's lake. */
  place: string | null;
  /** The whole sheet: a press anywhere on the card but on its other buttons. */
  onOpen: () => void;
  /** `null` for a visitor. */
  onEdit: (() => void) | null;
  onClose: () => void;
  /** The depth, at the foot of the card. */
  children: ReactNode;
};

/** The chosen pin or site in short, on the map: pressed, it opens the whole sheet. One card per pin or site. */
export function SummaryCard({ kind, name, place, onOpen, onEdit, onClose, children }: Props) {
  const opener = useRef<HTMLButtonElement>(null);
  const hintId = useId();

  // At its marker the card is put on the page after it is drawn: it takes the keyboard on the next frame. Without
  // scrolling: the map may still be on its way to the marker.
  useEffect(() => {
    const frame = requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <article className="pin-summary">
      <div className="pin-sheet-head">
        <div className="pin-sheet-title">
          <p className="pin-type">{kind}</p>
          <h3>
            <button
              type="button"
              ref={opener}
              className="pin-summary-open"
              aria-describedby={hintId}
              onClick={onOpen}
            >
              <span className="pin-summary-name">{name}</span>
            </button>
          </h3>
          <span id={hintId} hidden>
            {text.pins.openSheet}
          </span>
          {place && <p className="pin-place">{place}</p>}
        </div>
        <button type="button" className="pin-close" aria-label={text.pins.close} onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <div className="pin-summary-foot">
        <div className="pin-summary-depth">{children}</div>
        {onEdit && (
          <button type="button" className="pin-close" aria-label={text.pins.edit} onClick={onEdit}>
            <Icon name="edit" />
          </button>
        )}
      </div>
    </article>
  );
}
