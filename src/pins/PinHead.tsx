import type { Ref } from "react";
import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { Icon } from "../ui/Icon";
import { PinBadge } from "./PinBadge";
import { PIN_TYPE_LABELS } from "./pin-types";
import "./pin-sheet.css";

type Props = { pin: Pin; titleRef: Ref<HTMLHeadingElement>; onClose: () => void };

/** The top of a pin's sheet or short card: its type and name, and the cross that closes it. */
export function PinHead({ pin, titleRef, onClose }: Props) {
  return (
    <div className="pin-sheet-head">
      <div className="pin-sheet-title">
        <p className="pin-type">
          <PinBadge type={pin.type} />
          {PIN_TYPE_LABELS[pin.type]}
        </p>
        <h3 ref={titleRef} tabIndex={-1}>
          {pin.name}
        </h3>
      </div>
      <button type="button" className="pin-close" aria-label={fr.pins.close} onClick={onClose}>
        <Icon name="close" />
      </button>
    </div>
  );
}
