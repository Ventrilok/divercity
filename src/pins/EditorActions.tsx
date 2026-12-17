import type { WriteFailure } from "../data/write-result";
import { text } from "../i18n/text";

type Props = {
  failure: WriteFailure | null;
  saving: boolean;
  /** The pin is gone: there is nothing left to save over. */
  deleted: boolean;
  onCancel: () => void;
};

// A conflict never arrives here: the form shows it with its own message.
const failureText = (): Record<WriteFailure, string> => ({
  conflict: text.editor.failed,
  refused: text.editor.refused,
  limited: text.editor.limited,
  taken: text.editor.failed,
  // The pin's site was deleted meanwhile: a live pin needs a live site.
  "in-use": text.editor.siteGone,
  // Only a site's entry move is refused this way.
  stranded: text.editor.failed,
  "signed-out": text.editor.signedOut,
  failed: text.editor.failed,
});

// While a save is under way both buttons are off: a cancel then would race the answer.
export function EditorActions({ failure, saving, deleted, onCancel }: Props) {
  return (
    <>
      {failure && <p role="alert">{failureText()[failure]}</p>}
      <div className="pin-actions">
        <button type="submit" className="pin-save button-primary" disabled={saving || deleted}>
          {text.editor.save}
        </button>
        <button
          type="button"
          className="pin-cancel button-secondary"
          disabled={saving}
          onClick={onCancel}
        >
          {text.editor.cancel}
        </button>
      </div>
    </>
  );
}
