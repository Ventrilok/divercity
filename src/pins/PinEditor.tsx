import { useEffect, useRef } from "react";
import type { Site } from "../data/site-row";
import { text } from "../i18n/text";
import type { NamedLake } from "../lib/lake-tiles";
import { DepthLine } from "./DepthLine";
import { EditorActions } from "./EditorActions";
import type { PinDraft } from "./draft";
import type { Editor } from "./panel-state";
import { NoteField } from "./NoteField";
import { PositionField, type PositionControl } from "../ui/PositionField";
import { SiteField } from "./SiteField";
import { TypeField } from "./TypeField";
import "../ui/editor.css";
import "../ui/sheet.css";
import "../ui/summary.css";

export type PinEditorProps = {
  editor: Editor;
  /** Every live site, to choose the pin's from. */
  sites: readonly Site[];
  lakes: readonly NamedLake[];
  saving: boolean;
  onChange: (change: Partial<PinDraft>) => void;
  /** « Réessayer », once the depth could not be read. */
  onRetryDepth: () => void;
  onSave: () => void;
  onCancel: () => void;
  position: PositionControl;
};

export function PinEditor(props: PinEditorProps) {
  const { editor, sites, saving, onChange, onSave, onCancel } = props;
  const title = useRef<HTMLHeadingElement>(null);
  const { draft } = editor;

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
      <div className="pin-fields">
        <h3 ref={title} tabIndex={-1}>
          {editor.base ? text.editor.editTitle : text.editor.newTitle}
        </h3>
        <SiteField
          site={draft.site}
          sites={sites}
          lakes={props.lakes}
          point={draft.point}
          onChange={(site) => onChange({ site })}
        />
        <label className="pin-field">
          <span className="pin-label">{text.editor.name}</span>
          <input
            type="text"
            required
            maxLength={80}
            value={draft.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </label>
        <TypeField value={draft.type} onChange={(type) => onChange({ type })} />
        <DepthLine
          depthM={draft.depthM}
          typedDepth={draft.typedDepth}
          onType={(typedDepth) => onChange({ typedDepth })}
          onRetry={props.onRetryDepth}
        />
        <NoteField value={draft.note} onChange={(note) => onChange({ note })} />
        <PositionField point={draft.point} hint={text.editor.follow} {...props.position} />
      </div>
      <EditorActions editor={editor} saving={saving} onCancel={onCancel} />
    </form>
  );
}
