import { useEffect, useRef } from "react";
import { text } from "../i18n/text";
import type { Editor } from "./panel-state";

/**
 * Each new conflict (a new kind or a new version of the pin) gives the message a new key: screen readers
 * announce it again, and it is scrolled into view, since a form scrolled down on a phone hides the top.
 */
export function ConflictNotice({ editor }: { editor: Editor }) {
  const notice = useRef<HTMLParagraphElement>(null);
  const { conflict } = editor;
  const key = conflict ? `${conflict.kind}:${editor.base?.updatedAt}` : null;

  useEffect(() => {
    if (key) notice.current?.scrollIntoView({ block: "nearest" });
  }, [key]);

  if (!conflict) return null;
  const message =
    conflict.kind === "deleted"
      ? text.editor.deletedMeanwhile
      : text.editor.changed(
          conflict.fields.map((field) => text.editor.fieldNames[field]).join(", "),
        );
  return (
    <p key={key} ref={notice} role="alert">
      {message}
    </p>
  );
}
