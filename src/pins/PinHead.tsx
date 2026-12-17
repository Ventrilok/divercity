import type { Ref } from "react";
import type { Pin } from "../data/pin-row";
import { text } from "../i18n/text";
import { SheetHead } from "../ui/SheetHead";
import { PinBadge } from "./PinBadge";

type Props = { pin: Pin; titleRef: Ref<HTMLHeadingElement>; onClose: () => void };

/** The top of a pin's sheet or short card: its type and name, and the cross that closes it. */
export function PinHead({ pin, titleRef, onClose }: Props) {
  const kind = (
    <>
      <PinBadge type={pin.type} />
      {text.pinTypes[pin.type]}
    </>
  );
  return <SheetHead kind={kind} name={pin.name} titleRef={titleRef} onClose={onClose} />;
}
