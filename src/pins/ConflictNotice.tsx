import { text } from "../i18n/text";
import type { Editor } from "./panel-state";

/**
 * Each new conflict (a new kind or a new version of the pin) gives the message a new key: screen readers
 * announce it again.
 */
export function ConflictNotice({ editor }: { editor: Editor }) {
  const { conflict } = editor;
  if (!conflict) return null;
  const message =
    conflict.kind === "deleted"
      ? text.editor.deletedMeanwhile
      : text.editor.changed(
          conflict.fields.map((field) => text.editor.fieldNames[field]).join(", "),
        );
  return (
    <p key={`${conflict.kind}:${editor.base?.updatedAt}`} role="alert">
      {message}
    </p>
  );
}
