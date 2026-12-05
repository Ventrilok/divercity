import type { DepthSource } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { depthEdited, type PinDraft } from "./draft";

type Props = {
  draft: PinDraft;
  onChange: (draft: PinDraft) => void;
};

const SOURCES: readonly { value: DepthSource; label: string }[] = [
  { value: "model", label: fr.editor.model },
  { value: "measured", label: fr.editor.measured },
];

export function DepthFields({ draft, onChange }: Props) {
  const hasDepth = draft.depthText !== "";
  return (
    <>
      <label className="pin-field">
        <span className="pin-label">{fr.editor.depth}</span>
        <input
          type="text"
          inputMode="decimal"
          pattern="0[.,][1-9]|[1-9][0-9]{0,2}([.,][0-9])?"
          title={fr.editor.depthFormat}
          value={draft.depthText}
          onChange={(event) => onChange(depthEdited(draft, event.target.value))}
        />
      </label>
      <fieldset className="pin-sources" disabled={!hasDepth}>
        <legend className="pin-label">{fr.editor.depthSource}</legend>
        {SOURCES.map(({ value, label }) => (
          <label key={value} className="pin-source">
            <input
              type="radio"
              name="depthSource"
              required={hasDepth}
              checked={draft.depthSource === value}
              onChange={() => onChange({ ...draft, depthSource: value })}
            />
            {label}
          </label>
        ))}
      </fieldset>
    </>
  );
}
