import type { ReactNode } from "react";
import { Icon } from "../ui/Icon";
import type { IconName } from "../ui/icon-paths";

type Props = {
  icon: IconName;
  /** Left out when what comes before the text already names the fact. */
  label?: string;
  /** What divers chose, before their text. */
  children?: ReactNode;
  /** A diver's text, always as plain text. */
  note?: string;
};

/** A practical fact on a site's sheet: its name, then what divers said of it. */
export function SiteFactRow({ icon, label, children, note = "" }: Props) {
  return (
    <li className="sheet-info-row site-fact">
      <Icon name={icon} />
      <div className="sheet-info-text">
        {label && <span className="pin-label">{label}</span>}
        {children}
        {note.trim() !== "" && <p className="pin-note">{note}</p>}
      </div>
    </li>
  );
}
