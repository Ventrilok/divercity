import { text } from "../i18n/text";
import type { Notice } from "./panel-state";

const noticeText = (): Record<Notice, string> => ({
  finishEditing: text.pins.finishEditing,
  removed: text.deletion.removed,
  changed: text.deletion.changed,
  siteGone: text.deletion.siteGone,
  tooFar: text.deletion.tooFar,
  limited: text.editor.limited,
  "signed-out": text.editor.signedOut,
  failed: text.editor.failed,
  missing: text.links.missing,
  sightingsLimited: text.sightings.limited,
  sightingSignedOut: text.sightings.signedOut,
});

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
        {noticeText()[notice]}
      </p>
    );
  }
  if (!onRetry) return null;
  return (
    <p role="alert" className="pin-notice">
      {text.pins.loadFailed}{" "}
      <button type="button" className="pins-retry" onClick={onRetry}>
        {text.pins.retry}
      </button>
    </p>
  );
}
