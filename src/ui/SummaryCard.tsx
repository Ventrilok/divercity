import { useEffect, useId, useRef, type ReactNode } from "react";
import { text } from "../i18n/text";
import { IconButton } from "./IconButton";
import "./sheet.css";
import "./summary.css";

type Props = {
  /** Left of the type and the name: the pin's badge, the site's. */
  badge: ReactNode;
  /** Above the name, such as a pin's type. */
  kind: string;
  name: string;
  /** Under the name: a pin's site, a site's lake. */
  place: string | null;
  /** The whole sheet: a press anywhere on the card but on its other buttons. */
  onOpen: () => void;
  onClose: () => void;
  /** The whole sheet's row of icons. */
  actions: ReactNode;
  /** The depth, and a share's outcome. */
  children: ReactNode;
};

/** The chosen pin or site in short, on the map: pressed, it opens the whole sheet. One card per pin or site. */
export function SummaryCard({
  badge,
  kind,
  name,
  place,
  onOpen,
  onClose,
  actions,
  children,
}: Props) {
  const opener = useRef<HTMLButtonElement>(null);
  const hintId = useId();

  // At its marker the card is put on the page after it is drawn: it takes the keyboard on the next frame. Without
  // scrolling: the map may still be on its way to the marker. Opened by « Supprimer » in a pin's menu, its question
  // takes the keyboard.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const question = opener.current
        ?.closest(".pin-summary")
        ?.querySelector<HTMLElement>(".pin-confirm-question");
      (question ?? opener.current)?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <article className="pin-summary">
      <div className="pin-sheet-head">
        {badge}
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
        <IconButton icon="close" name={text.pins.close} onPress={onClose} />
      </div>
      <div className="pin-summary-depth">{children}</div>
      {actions}
    </article>
  );
}
