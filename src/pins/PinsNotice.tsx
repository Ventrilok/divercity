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

/** One place for every notice about the pins, at the foot of the map, whatever the panel shows. */
export function PinsNotice({ notice }: { notice: Notice }) {
  return (
    <p key={notice} role="alert" className="pin-notice">
      {NOTICE_TEXT[notice]}
    </p>
  );
}
