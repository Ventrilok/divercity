import { useEffect, useRef } from "react";
import type { Pin } from "../data/pin-row";
import { dateLocale, text } from "../i18n/text";
import { formatDay } from "../lib/format";
import type { ShareStatus as Status } from "../lib/share-or-copy";
import { PinActions } from "./PinActions";
import { PinKind } from "./PinKind";
import { PinSheetFacts } from "./PinSheetFacts";
import { ShareStatus } from "./ShareStatus";
import { SheetHead } from "../ui/SheetHead";
import type { RemoveControl } from "../ui/SheetActions";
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
  const { pin, onClose } = props;
  const title = useRef<HTMLHeadingElement>(null);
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
      <PinActions {...props} />
      <ShareStatus status={props.shareStatus} />
      {props.invite && <p className="pin-invite">{text.pins.signInToEdit}</p>}
      {pin.note !== "" && <p className="pin-note">{pin.note}</p>}
      <p className="pin-modified">
        {text.pins.modified(formatDay(pin.updatedAt, dateLocale()), pin.authorName)}
      </p>
    </article>
  );
}
