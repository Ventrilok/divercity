import { useEffect, useRef } from "react";
import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { formatDay } from "../lib/format";
import type { ShareStatus as Status } from "../lib/share-or-copy";
import { PinHead } from "./PinHead";
import { PinSheetFacts } from "./PinSheetFacts";
import { ShareButton } from "./ShareButton";
import { ShareStatus } from "./ShareStatus";
import { Icon } from "../ui/Icon";
import { SheetActions, type RemoveControl } from "../ui/SheetActions";
import "../ui/sheet.css";

/** What a signed-in diver does from a pin's sheet. */
export type PinSheetActions = { onEdit: () => void; onMove: () => void; remove: RemoveControl };

export type PinSheetProps = {
  pin: Pin;
  /** The cross: the pin is no longer chosen. */
  onClose: () => void;
  /** `null` for a visitor, who can neither edit, move nor delete, and while the session is unknown. */
  actions: PinSheetActions | null;
  /** A visitor is invited to sign in; not while the session is unknown, so a diver never sees it flash by. */
  invite: boolean;
  /** « Mesurer depuis ici », for everyone: a measure starts at the pin, as from its menu. */
  onMeasure: () => void;
  onShare: () => void;
  /** How the last share of this pin went, from this sheet or from the pin's menu. */
  shareStatus: Status;
};

export function PinSheet(props: PinSheetProps) {
  const { pin, onClose, actions, invite, onShare, shareStatus } = props;
  const title = useRef<HTMLHeadingElement>(null);
  const measure = (
    <button type="button" className="pin-measure button-secondary" onClick={props.onMeasure}>
      {fr.mapMenu.measureFrom}
    </button>
  );

  // On the map the sheet is put on the page after it is drawn: the title takes the keyboard on the next frame.
  useEffect(() => {
    const frame = requestAnimationFrame(() => title.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [pin.id]);

  return (
    <article className="pin-sheet">
      <PinHead pin={pin} titleRef={title} onClose={onClose} />
      <PinSheetFacts pin={pin} />
      {pin.note !== "" && <p className="pin-note">{pin.note}</p>}
      <p className="pin-modified">{fr.pins.modified(formatDay(pin.updatedAt), pin.authorName)}</p>
      {actions ? (
        <SheetActions
          onEdit={actions.onEdit}
          remove={actions.remove}
          question={fr.deletion.confirm}
          before={measure}
        >
          <button type="button" className="pin-move-pin button-secondary" onClick={actions.onMove}>
            <Icon name="move" />
            {fr.pins.move}
          </button>
          <ShareButton onShare={onShare} />
        </SheetActions>
      ) : (
        <div className="pin-actions">
          {measure}
          <ShareButton onShare={onShare} />
        </div>
      )}
      <ShareStatus status={shareStatus} />
      {invite && <p className="pin-invite">{fr.pins.signInToEdit}</p>}
    </article>
  );
}
