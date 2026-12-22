import type { ReactNode, Ref } from "react";
import { text } from "../i18n/text";
import { IconButton } from "./IconButton";
import "./sheet.css";

type Props = {
  /** Left of the type and the name, such as a pin's badge. */
  badge?: ReactNode;
  /** Above the name, such as a pin's type. */
  kind: ReactNode;
  name: string;
  /** Under the name: a pin's site, a site's lake. */
  place: string | null;
  titleRef: Ref<HTMLHeadingElement>;
  onClose: () => void;
};

/** The top of a sheet: what it is and its name, and the cross that closes it. */
export function SheetHead({ badge, kind, name, place, titleRef, onClose }: Props) {
  return (
    <div className="pin-sheet-head">
      {badge}
      <div className="pin-sheet-title">
        <p className="pin-type">{kind}</p>
        <h3 ref={titleRef} tabIndex={-1}>
          {name}
        </h3>
        {place && <p className="pin-place">{place}</p>}
      </div>
      <IconButton icon="close" name={text.pins.close} onPress={onClose} />
    </div>
  );
}
