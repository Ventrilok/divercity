import type { WriteFailure } from "../data/write-result";
import { fr } from "../i18n/fr";

type Props = {
  failure: WriteFailure | null;
  saving: boolean;
  onCancel: () => void;
};

// A conflict (someone else changed the pin) shows the generic text until it has its own flow.
const FAILURE_TEXT: Record<WriteFailure, string> = {
  conflict: fr.editor.failed,
  refused: fr.editor.refused,
  limited: fr.editor.limited,
  "signed-out": fr.editor.signedOut,
  failed: fr.editor.failed,
};

// While a save is under way both buttons are off: a cancel then would race the reload.
export function EditorActions({ failure, saving, onCancel }: Props) {
  return (
    <>
      {failure && <p role="alert">{FAILURE_TEXT[failure]}</p>}
      <div className="pin-actions">
        <button type="submit" className="pin-save" disabled={saving}>
          {fr.editor.save}
        </button>
        <button type="button" className="pin-cancel" disabled={saving} onClick={onCancel}>
          {fr.editor.cancel}
        </button>
      </div>
    </>
  );
}
