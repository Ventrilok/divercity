import { useEffect, useRef } from "react";
import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { formatDay } from "../lib/format";
import { PinBadge } from "./PinBadge";
import { PIN_COLORS, PIN_TYPE_LABELS } from "./pin-types";
import { PinSheetFacts } from "./PinSheetFacts";
import { ShareButton } from "./ShareButton";
import { ShareStatus } from "./ShareStatus";
import { useShare } from "./useShare";
import { SheetActions, type SheetActionsProps } from "./SheetActions";
import "./pin-sheet.css";

type Props = {
  pin: Pin;
  /** How many pins the list then shows. */
  pinCount: number;
  onBack: () => void;
  /** `null` for a visitor, who can neither edit, move nor delete. */
  actions: SheetActionsProps | null;
};

export function PinSheet({ pin, pinCount, onBack, actions }: Props) {
  const { share, status } = useShare(pin);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus();
  }, [pin.id]);

  return (
    <article className="pin-sheet">
      <p className="pin-type" style={{ color: PIN_COLORS[pin.type] }}>
        <PinBadge type={pin.type} />
        {PIN_TYPE_LABELS[pin.type]}
      </p>
      <h3 ref={title} tabIndex={-1}>
        {pin.name}
      </h3>
      <PinSheetFacts pin={pin} />
      {pin.note !== "" && <p className="pin-note">{pin.note}</p>}
      <p className="pin-modified">{fr.pins.modified(formatDay(pin.updatedAt), pin.authorName)}</p>
      {actions ? (
        <SheetActions {...actions}>
          <ShareButton onShare={share} />
        </SheetActions>
      ) : (
        <div className="pin-actions">
          <ShareButton onShare={share} />
        </div>
      )}
      <ShareStatus status={status} />
      <button type="button" className="pin-back" onClick={onBack}>
        {fr.pins.seeAll(pinCount)}
      </button>
    </article>
  );
}
