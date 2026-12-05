import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";
import { DepthFields } from "./DepthFields";
import { ConflictNotice } from "./ConflictNotice";
import { EditorActions } from "./EditorActions";
import type { PinDraft } from "./draft";
import type { Editor, Notice } from "./panel-state";
import { PositionField, type MoveControl } from "./PositionField";
import { TypeField } from "./TypeField";
import "./pin-sheet.css";

export type PinEditorProps = {
  editor: Editor;
  saving: boolean;
  onChange: (draft: PinDraft) => void;
  onSave: () => void;
  onCancel: () => void;
  move: MoveControl;
};

type Props = PinEditorProps & { notice: Notice | null };

export function PinEditor({ editor, notice, saving, move, onChange, onSave, onCancel }: Props) {
  const title = useRef<HTMLHeadingElement>(null);
  const { draft, failure, conflict } = editor;

  useEffect(() => {
    title.current?.focus();
  }, []);

  return (
    <form
      className="pin-editor"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      {notice && <p role="alert">{fr.pins[notice]}</p>}
      <h3 ref={title} tabIndex={-1}>
        {editor.base ? fr.editor.editTitle : fr.editor.newTitle}
      </h3>
      {conflict && <ConflictNotice conflict={conflict} />}
      <label className="pin-field">
        <span className="pin-label">{fr.editor.name}</span>
        <input
          type="text"
          required
          maxLength={80}
          value={draft.name}
          onChange={(event) => onChange({ ...draft, name: event.target.value })}
        />
      </label>
      <TypeField value={draft.type} onChange={(type) => onChange({ ...draft, type })} />
      <DepthFields draft={draft} onChange={onChange} />
      <label className="pin-field">
        <span className="pin-label">{fr.editor.note}</span>
        <textarea
          rows={3}
          maxLength={2000}
          value={draft.note}
          onChange={(event) => onChange({ ...draft, note: event.target.value })}
        />
      </label>
      <PositionField point={draft.point} move={move} />
      <EditorActions
        failure={failure}
        saving={saving}
        deleted={conflict?.kind === "deleted"}
        onCancel={onCancel}
      />
    </form>
  );
}
