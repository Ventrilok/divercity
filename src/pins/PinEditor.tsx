import { useEffect, useRef } from "react";
import type { Site } from "../data/site-row";
import { text } from "../i18n/text";
import { DepthFields } from "./DepthFields";
import { ConflictNotice } from "./ConflictNotice";
import { EditorActions } from "./EditorActions";
import type { PinDraft } from "./draft";
import type { Editor } from "./panel-state";
import { NoteField } from "./NoteField";
import { PositionField, type PositionControl } from "../ui/PositionField";
import { SiteField } from "./SiteField";
import { TypeField } from "./TypeField";
import "../ui/editor.css";
import "../ui/sheet.css";

export type PinEditorProps = {
  editor: Editor;
  /** Every live site, to choose the pin's from. */
  sites: readonly Site[];
  saving: boolean;
  onChange: (draft: PinDraft) => void;
  onSave: () => void;
  onCancel: () => void;
  position: PositionControl;
};

export function PinEditor(props: PinEditorProps) {
  const { editor, sites, saving, onChange, onSave, onCancel } = props;
  const title = useRef<HTMLHeadingElement>(null);
  const { draft, failure } = editor;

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
      <h3 ref={title} tabIndex={-1}>
        {editor.base ? text.editor.editTitle : text.editor.newTitle}
      </h3>
      <ConflictNotice editor={editor} />
      <SiteField
        site={draft.site}
        sites={sites}
        point={draft.point}
        onChange={(site) => onChange({ ...draft, site })}
      />
      <label className="pin-field">
        <span className="pin-label">{text.editor.name}</span>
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
      <NoteField value={draft.note} onChange={(note) => onChange({ ...draft, note })} />
      <PositionField point={draft.point} hint={text.editor.follow} {...props.position} />
      <EditorActions
        failure={failure}
        saving={saving}
        deleted={editor.conflict?.kind === "deleted"}
        onCancel={onCancel}
      />
    </form>
  );
}
