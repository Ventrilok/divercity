import { useEffect, useRef } from "react";
import type { Pin } from "../data/pin-row";
import { dateLocale, text } from "../i18n/text";
import { formatDay } from "../lib/format";
import type { ShareStatus as Status } from "../lib/share-or-copy";
import { PinKind } from "./PinKind";
import { PinSheetFacts } from "./PinSheetFacts";
import { ShareButton } from "./ShareButton";
import { ShareStatus } from "./ShareStatus";
import { Icon } from "../ui/Icon";
import { SheetHead } from "../ui/SheetHead";
import { SheetActions, type RemoveControl } from "../ui/SheetActions";
import "../ui/sheet.css";

/** What a signed-in diver does from a pin's sheet. */
export type PinSheetActions = { onEdit: () => void; onMove: () => void; remove: RemoveControl };

export type PinSheetProps = {
  pin: Pin;
  /** `null` until the sites are read. */
  siteName: string | null;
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
      {text.mapMenu.measureFrom}
    </button>
  );

  useEffect(() => {
    title.current?.focus();
  }, [pin.id]);

  return (
    <article className="pin-sheet">
      <SheetHead
        kind={<PinKind type={pin.type} />}
        name={pin.name}
        place={props.siteName}
        titleRef={title}
        onClose={onClose}
      />
      <PinSheetFacts pin={pin} />
      {pin.note !== "" && <p className="pin-note">{pin.note}</p>}
      <p className="pin-modified">
        {text.pins.modified(formatDay(pin.updatedAt, dateLocale()), pin.authorName)}
      </p>
      {actions ? (
        <SheetActions
          onEdit={actions.onEdit}
          remove={actions.remove}
          question={text.deletion.confirm}
          before={measure}
        >
          <button type="button" className="pin-move-pin button-secondary" onClick={actions.onMove}>
            <Icon name="move" />
            {text.pins.move}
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
      {invite && <p className="pin-invite">{text.pins.signInToEdit}</p>}
    </article>
  );
}
