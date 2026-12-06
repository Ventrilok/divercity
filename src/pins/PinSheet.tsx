import { useEffect, useRef } from "react";
import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { wgs84ToLv95 } from "../lib/coords";
import { formatDay, formatDepthM, formatLv95 } from "../lib/format";
import { PIN_COLORS, PIN_TYPE_LABELS } from "./pin-types";
import { ShareButton } from "./ShareButton";
import { ShareStatus } from "./ShareStatus";
import { useShare } from "./useShare";
import { SheetActions, type SheetActionsProps } from "./SheetActions";
import "./pin-sheet.css";

type Props = {
  pin: Pin;
  onBack: () => void;
  /** `null` for a visitor, who can neither edit nor delete. */
  actions: SheetActionsProps | null;
};

function depthText(pin: Pin): string {
  if (pin.depthM === null) return fr.pins.noDepth;
  const depth = formatDepthM(pin.depthM);
  return pin.depthSource ? fr.pins.depth(depth, fr.depthSources[pin.depthSource]) : depth;
}

export function PinSheet({ pin, onBack, actions }: Props) {
  const { share, status } = useShare(pin);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus();
  }, [pin.id]);

  return (
    <article className="pin-sheet">
      <button type="button" className="pin-back" onClick={onBack}>
        {fr.pins.backToList}
      </button>
      <h3 ref={title} tabIndex={-1}>
        {pin.name}
      </h3>
      <p className="pin-type">
        <span className="pin-dot" style={{ background: PIN_COLORS[pin.type] }} />
        {PIN_TYPE_LABELS[pin.type]}
      </p>
      <p>{depthText(pin)}</p>
      <p>
        <span className="pin-label">{fr.pins.position}</span>
        {formatLv95(wgs84ToLv95(pin.point))}
      </p>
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
    </article>
  );
}
