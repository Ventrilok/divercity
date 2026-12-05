import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";
import { wgs84ToLv95 } from "../lib/coords";
import { formatLv95 } from "../lib/format";
import type { Editor, Notice } from "./panel-state";
import "./pin-sheet.css";

type Props = {
  editor: Editor;
  notice: Notice | null;
  onCancel: () => void;
};

export function PinEditor({ editor, notice, onCancel }: Props) {
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus();
  }, []);

  return (
    <form className="pin-editor" onSubmit={(event) => event.preventDefault()}>
      {notice && <p role="alert">{fr.pins[notice]}</p>}
      <h3 ref={title} tabIndex={-1}>
        {fr.editor.newTitle}
      </h3>
      <p>
        <span className="pin-label">{fr.editor.position}</span>
        {formatLv95(wgs84ToLv95(editor.draft.point))}
      </p>
      <button type="button" className="pin-cancel" onClick={onCancel}>
        {fr.editor.cancel}
      </button>
    </form>
  );
}
