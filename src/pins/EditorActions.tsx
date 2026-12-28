import type { WriteFailure } from "../data/write-result";
import { text } from "../i18n/text";
import { ConflictNotice } from "./ConflictNotice";
import type { Editor } from "./panel-state";

type Props = {
  editor: Editor;
  saving: boolean;
  onCancel: () => void;
};

// A conflict never arrives here: the notice shows it with its own message.
const failureText = (): Record<WriteFailure, string> => ({
  conflict: text.editor.failed,
  refused: text.editor.refused,
  limited: text.editor.limited,
  taken: text.editor.failed,
  // The pin's site was deleted meanwhile: a live pin needs a live site.
  "in-use": text.editor.siteGone,
  // Only a site is refused these ways.
  "unknown-lake": text.editor.failed,
  stranded: text.editor.failed,
  "signed-out": text.editor.signedOut,
  failed: text.editor.failed,
});

// The foot of the form, in sight while its fields scroll. While a save is under way both buttons are off: a cancel
// then would race the answer.
export function EditorActions({ editor, saving, onCancel }: Props) {
  const { failure, conflict, saveAsked } = editor;
  // The pin is gone: there is nothing left to save over.
  const deleted = conflict?.kind === "deleted";
  return (
    <div className="pin-foot">
      <ConflictNotice editor={editor} />
      {failure && <p role="alert">{failureText()[failure]}</p>}
      <div className="pin-actions">
        <button
          type="button"
          className="pin-cancel button-secondary"
          disabled={saving}
          onClick={onCancel}
        >
          {text.editor.cancel}
        </button>
        <button
          type="submit"
          className="pin-save button-primary"
          disabled={saving || saveAsked || deleted}
        >
          {text.editor.save}
        </button>
      </div>
    </div>
  );
}
