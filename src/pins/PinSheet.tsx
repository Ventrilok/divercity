import { useEffect, useEffectEvent, useRef } from "react";
import type { Pin } from "../data/pin-row";
import { text } from "../i18n/text";
import type { ShareStatus as Status } from "../lib/share-or-copy";
import { PinActions } from "./PinActions";
import { PinBadge } from "./PinBadge";
import { PinInfo } from "./PinInfo";
import { PinRemove } from "./PinRemove";
import { ShareStatus } from "./ShareStatus";
import { CardDepth } from "../ui/CardDepth";
import { depthText } from "../ui/depth-text";
import type { PinSighting } from "../ui/pin-sighting";
import { SheetHead } from "../ui/SheetHead";
import type { RemoveControl } from "../ui/SheetActions";
import "../ui/sheet.css";
import "../ui/sheet-info.css";
import "../ui/summary.css";

/** What a signed-in diver does from a pin's sheet. */
export type PinSheetActions = { onEdit: () => void; onMove: () => void; remove: RemoveControl };

export type PinSheetProps = {
  pin: Pin;
  /** `null` until the sites are read. */
  siteName: string | null;
  /** How many pins the site holds. */
  sitePinCount: number;
  /** Shows the pin's site; left out where no site can be shown. */
  onSite?: () => void;
  /** The cross: the pin is no longer chosen. */
  onClose: () => void;
  /** `null` for a visitor, who can neither edit, move nor delete, and while the session is unknown. */
  actions: PinSheetActions | null;
  /** Its badge, for everyone, and « Je l'ai vue », for a diver who did not place it. */
  sighting: PinSighting;
  /** A visitor is invited to sign in; not while the session is unknown, so a diver never sees it flash by. */
  invite: boolean;
  /** « Mesurer depuis ici », for everyone: a measure starts at the pin, as from its menu. */
  onMeasure: () => void;
  onShare: () => void;
  /** How the last share of this pin went, from this sheet or from the pin's menu. */
  shareStatus: Status;
};

export function PinSheet(props: PinSheetProps) {
  const { pin, siteName, onClose } = props;
  const title = useRef<HTMLHeadingElement>(null);
  // Opened from the pin's menu on « Supprimer », the keyboard stays on the question its foot asks.
  const focusTitle = useEffectEvent(() => {
    if (!props.actions?.remove.confirming) title.current?.focus();
  });
  useEffect(() => {
    focusTitle();
  }, [pin.id]);
  const seenButton = useRef<HTMLButtonElement>(null);
  const { mineAt } = props.sighting;
  // « Retirer » goes with its row: the keyboard, which would fall back to the page, goes to « Je l'ai vue ».
  useEffect(() => {
    if (mineAt === null && document.activeElement === document.body) seenButton.current?.focus();
  }, [mineAt]);
  const site = siteName && {
    name: siteName,
    pinCount: props.sitePinCount,
    onOpen: props.onSite ?? null,
  };

  return (
    <article className="pin-sheet">
      <SheetHead
        badge={<PinBadge type={pin.type} />}
        kind={text.pinTypes[pin.type]}
        name={pin.name}
        place={siteName}
        titleRef={title}
        onClose={onClose}
      />
      <PinActions {...props} seenRef={seenButton} />
      <ShareStatus status={props.shareStatus} />
      <CardDepth depth={pin.depthM === null ? null : depthText(pin)} badge={props.sighting.badge} />
      {pin.note !== "" && <p className="pin-note">{pin.note}</p>}
      <PinInfo pin={pin} site={site || null} sighting={props.sighting} />
      {props.invite && <p className="pin-invite">{text.pins.signInToEdit}</p>}
      {props.actions && <PinRemove remove={props.actions.remove} />}
    </article>
  );
}
