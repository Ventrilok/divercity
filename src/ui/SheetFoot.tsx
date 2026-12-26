import type { ReactNode } from "react";
import { text } from "../i18n/text";

type Props = {
  /** The last change, such as « Modifiée le 14 décembre 2026 ». */
  modified: string;
  author: string | null;
  /** « Supprimer », for a signed-in diver. */
  children: ReactNode;
};

/** The foot of a sheet: its last change, who made it, and « Supprimer » on the same row. */
export function SheetFoot({ modified, author, children }: Props) {
  return (
    <div className="sheet-foot">
      <p className="pin-modified">
        {modified} {author && <span className="sheet-foot-author">{text.pinsPage.by(author)}</span>}
      </p>
      {children}
    </div>
  );
}
