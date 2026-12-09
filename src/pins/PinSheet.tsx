import { useEffect, useRef } from "react";
import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { formatDay } from "../lib/format";
import type { ShareStatus as Status } from "../lib/share-or-copy";
import { PinHead } from "./PinHead";
import { PinSheetFacts } from "./PinSheetFacts";
import { ShareButton } from "./ShareButton";
import { ShareStatus } from "./ShareStatus";
import { SheetActions, type SheetActionsProps } from "./SheetActions";
import "./pin-sheet.css";

export type PinSheetProps = {
  pin: Pin;
  /** The cross: the pin is no longer chosen. */
  onClose: () => void;
  /** `null` for a visitor, who can neither edit, move nor delete, and while the session is unknown. */
  actions: SheetActionsProps | null;
  /** A visitor is invited to sign in; not while the session is unknown, so a diver never sees it flash by. */
  invite: boolean;
  onShare: () => void;
  /** How the last share of this pin went, from this sheet or from the pin's menu. */
  shareStatus: Status;
};

export function PinSheet({ pin, onClose, actions, invite, onShare, shareStatus }: PinSheetProps) {
  const title = useRef<HTMLHeadingElement>(null);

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
        <SheetActions {...actions}>
          <ShareButton onShare={onShare} />
        </SheetActions>
      ) : (
        <div className="pin-actions">
          <ShareButton onShare={onShare} />
        </div>
      )}
      <ShareStatus status={shareStatus} />
      {invite && <p className="pin-invite">{fr.pins.signInToEdit}</p>}
    </article>
  );
}
