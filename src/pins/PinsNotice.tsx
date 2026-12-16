import { fr } from "../i18n/fr";
import type { Notice } from "./panel-state";

const NOTICE_TEXT: Record<Notice, string> = {
  finishEditing: fr.pins.finishEditing,
  removed: fr.deletion.removed,
  changed: fr.deletion.changed,
  siteGone: fr.deletion.siteGone,
  tooFar: fr.deletion.tooFar,
  limited: fr.editor.limited,
  "signed-out": fr.editor.signedOut,
  failed: fr.editor.failed,
  missing: fr.links.missing,
};

type Props = {
  notice: Notice | null;
  /** Set when the pins could not be read: the failure shows, with a way to read them again. */
  onRetry: (() => void) | null;
};

/** One place for every notice about the pins, at the foot of the map, whatever the panel shows. */
export function PinsNotice({ notice, onRetry }: Props) {
  if (notice) {
    return (
      <p key={notice} role="alert" className="pin-notice">
        {NOTICE_TEXT[notice]}
      </p>
    );
  }
  if (!onRetry) return null;
  return (
    <p role="alert" className="pin-notice">
      {fr.pins.loadFailed}{" "}
      <button type="button" className="pins-retry" onClick={onRetry}>
        {fr.pins.retry}
      </button>
    </p>
  );
}
