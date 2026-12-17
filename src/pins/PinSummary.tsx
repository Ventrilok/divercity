import { useEffect, useRef } from "react";
import type { Pin } from "../data/pin-row";
import { text } from "../i18n/text";
import type { ShareStatus as Status } from "../lib/share-or-copy";
import { Icon } from "../ui/Icon";
import { depthText } from "../ui/depth-text";
import { PinHead } from "./PinHead";
import { ShareStatus } from "./ShareStatus";
import "../ui/summary.css";

export type PinSummaryProps = {
  pin: Pin;
  /** « Voir la fiche »: the whole sheet. */
  onOpen: () => void;
  /** `null` for a visitor. */
  onEdit: (() => void) | null;
  onShare: () => void;
  shareStatus: Status;
  onClose: () => void;
};

/** On a phone, the chosen pin at the foot of the map: its type, name and depth, and the way to its whole sheet. */
export function PinSummary({
  pin,
  onOpen,
  onEdit,
  onShare,
  shareStatus,
  onClose,
}: PinSummaryProps) {
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus();
  }, [pin.id]);

  return (
    <article className="pin-summary">
      <PinHead pin={pin} titleRef={title} onClose={onClose} />
      <p className="pin-summary-depth">
        <span className="number">{depthText(pin)}</span>
        {pin.depthM !== null && pin.depthSource && (
          <span data-source={pin.depthSource}>{text.depthSources[pin.depthSource]}</span>
        )}
      </p>
      <div className="pin-summary-actions">
        <button type="button" className="button-inverse" onClick={onOpen}>
          {text.pins.openSheet}
        </button>
        {onEdit && (
          <button type="button" className="button-secondary" onClick={onEdit}>
            {text.pins.edit}
          </button>
        )}
        <button
          type="button"
          className="button-secondary pin-summary-share"
          aria-label={text.share.button}
          onClick={onShare}
        >
          <Icon name="link" />
        </button>
      </div>
      <ShareStatus status={shareStatus} />
    </article>
  );
}
