import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";
import type { Notice } from "./panel-state";

const NOTICE_TEXT: Record<Notice, string> = {
  finishEditing: fr.pins.finishEditing,
  removed: fr.deletion.removed,
  changed: fr.deletion.changed,
  limited: fr.editor.limited,
  "signed-out": fr.editor.signedOut,
  failed: fr.editor.failed,
  missing: fr.links.missing,
};

/** One place for every notice, over the list, the sheet and the form. It is scrolled into view when it appears. */
export function PanelNotice({ notice }: { notice: Notice | null }) {
  const paragraph = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (notice) paragraph.current?.scrollIntoView({ block: "nearest" });
  }, [notice]);

  if (!notice) return null;
  return (
    <p key={notice} ref={paragraph} role="alert" className="pin-notice">
      {NOTICE_TEXT[notice]}
    </p>
  );
}
