import type { ReactNode, Ref } from "react";
import { text } from "../i18n/text";
import { IconButton } from "./IconButton";
import "./sheet.css";

type Props = {
  /** Above the name, such as a pin's type with its badge. */
  kind: ReactNode;
  name: string;
  titleRef: Ref<HTMLHeadingElement>;
  onClose: () => void;
};

/** The top of a sheet: what it is and its name, and the cross that closes it. */
export function SheetHead({ kind, name, titleRef, onClose }: Props) {
  return (
    <div className="pin-sheet-head">
      <div className="pin-sheet-title">
        <p className="pin-type">{kind}</p>
        <h3 ref={titleRef} tabIndex={-1}>
          {name}
        </h3>
      </div>
      <IconButton icon="close" name={text.pins.close} onPress={onClose} />
    </div>
  );
}
