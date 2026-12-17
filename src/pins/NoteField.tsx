import { text } from "../i18n/text";

type Props = { value: string; onChange: (note: string) => void };

export function NoteField({ value, onChange }: Props) {
  return (
    <label className="pin-field">
      <span className="pin-label">{text.editor.note}</span>
      <textarea
        rows={3}
        maxLength={2000}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
