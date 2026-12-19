import type { ReactNode, Ref } from "react";
import { text } from "../i18n/text";
import { Icon } from "./Icon";
import "./sheet.css";

type Props = {
  /** Above the name, such as a pin's type. */
  kind: ReactNode;
  name: string;
  /** Under the name: a pin's site, a site's lake. */
  place: string | null;
  titleRef: Ref<HTMLHeadingElement>;
  onClose: () => void;
};

/** The top of a sheet: what it is and its name, and the cross that closes it. */
export function SheetHead({ kind, name, place, titleRef, onClose }: Props) {
  return (
    <div className="pin-sheet-head">
      <div className="pin-sheet-title">
        <p className="pin-type">{kind}</p>
        <h3 ref={titleRef} tabIndex={-1}>
          {name}
        </h3>
        {place && <p className="pin-place">{place}</p>}
      </div>
      <button type="button" className="pin-close" aria-label={text.pins.close} onClick={onClose}>
        <Icon name="close" />
      </button>
    </div>
  );
}
