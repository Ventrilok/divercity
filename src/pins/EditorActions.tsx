import type { WriteFailure } from "../data/write-result";
import { fr } from "../i18n/fr";

type Props = {
  failure: WriteFailure | null;
  saving: boolean;
  /** The pin is gone: there is nothing left to save over. */
  deleted: boolean;
  onCancel: () => void;
};

// A conflict never arrives here: the form shows it with its own message.
const FAILURE_TEXT: Record<WriteFailure, string> = {
  conflict: fr.editor.failed,
  refused: fr.editor.refused,
  limited: fr.editor.limited,
  "signed-out": fr.editor.signedOut,
  failed: fr.editor.failed,
};

// While a save is under way both buttons are off: a cancel then would race the reload.
export function EditorActions({ failure, saving, deleted, onCancel }: Props) {
  return (
    <>
      {failure && <p role="alert">{FAILURE_TEXT[failure]}</p>}
      <div className="pin-actions">
        <button type="submit" className="pin-save button-primary" disabled={saving || deleted}>
          {fr.editor.save}
        </button>
        <button
          type="button"
          className="pin-cancel button-secondary"
          disabled={saving}
          onClick={onCancel}
        >
          {fr.editor.cancel}
        </button>
      </div>
    </>
  );
}
