import type { PinType } from "../data/pin-row";
import { text } from "../i18n/text";
import { PinBadge } from "./PinBadge";

/** A pin's type, its badge and its word, above its name on the sheet and the short card. */
export function PinKind({ type }: { type: PinType }) {
  return (
    <>
      <PinBadge type={type} />
      {text.pinTypes[type]}
    </>
  );
}
