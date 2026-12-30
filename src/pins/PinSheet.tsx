import { useEffect, useEffectEvent, useRef } from "react";
import type { Pin } from "../data/pin-row";
import { text } from "../i18n/text";
import type { ShareStatus as Status } from "../lib/share-or-copy";
import { PinActions } from "./PinActions";
import { PinBadge } from "./PinBadge";
import { PinFoot } from "./PinFoot";
import { PinSiteRow } from "./PinSiteRow";
import { SeenTile } from "./SeenTile";
import { ShareStatus } from "./ShareStatus";
import { DepthTile } from "../ui/DepthTile";
import { NoteSection } from "../ui/NoteSection";
import type { PinSighting } from "../ui/pin-sighting";
import { PositionRow } from "../ui/PositionRow";
import type { RemoveControl } from "../ui/SheetActions";
import { SheetHead } from "../ui/SheetHead";
import { SheetSection } from "../ui/SheetSection";
import "../ui/sheet.css";
import "../ui/sheet-info.css";
import "../ui/sheet-cards.css";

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

function PinDepthTile({ depthM, depthTyped }: Pin) {
  return (
    <DepthTile
      label={text.pins.depthLabel}
      depthM={depthM}
      none={text.pins.noDepth}
      detail={depthTyped ? text.pins.depthTyped : null}
    />
  );
}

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

  return (
    <article className="pin-sheet">
      <SheetHead
        kind={
          <>
            <PinBadge type={pin.type} />
            {text.pinTypes[pin.type]}
          </>
        }
        name={pin.name}
        titleRef={title}
        onClose={onClose}
      />
      <PinActions {...props} />
      <ShareStatus status={props.shareStatus} />
      <NoteSection title={text.sheetTitles.note} text={pin.note} />
      <div className="sheet-tiles">
        <PinDepthTile {...pin} />
        <SeenTile badge={props.sighting.badge} />
      </div>
      <SheetSection title={text.sheetTitles.location}>
        <ul className="sheet-info">
          {siteName && (
            <PinSiteRow
              name={siteName}
              pinCount={props.sitePinCount}
              onOpen={props.onSite ?? null}
            />
          )}
          <PositionRow point={pin.point} />
        </ul>
      </SheetSection>
      <PinFoot pin={pin} seenAt={props.sighting.mineAt} remove={props.actions?.remove ?? null} />
      {props.invite && <p className="pin-invite">{text.pins.signInToEdit}</p>}
    </article>
  );
}
