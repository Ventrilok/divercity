import type { DepthSource } from "../data/pin-row";
import { text } from "../i18n/text";
import { depthEdited, type PinDraft } from "./draft";

type Props = {
  draft: PinDraft;
  onChange: (draft: PinDraft) => void;
};

const SOURCES: readonly DepthSource[] = ["measured", "model"];

export function DepthFields({ draft, onChange }: Props) {
  const hasDepth = draft.depthText !== "";
  return (
    <>
      <label className="pin-field">
        <span className="pin-label">{text.editor.depth}</span>
        <input
          type="text"
          inputMode="decimal"
          pattern="0[.,][1-9]|[1-9][0-9]{0,2}([.,][0-9])?"
          title={text.editor.depthFormat}
          value={draft.depthText}
          onChange={(event) => onChange(depthEdited(draft, event.target.value))}
        />
      </label>
      <fieldset className="pin-sources" disabled={!hasDepth}>
        <legend className="pin-label">{text.editor.depthSource}</legend>
        <div className="pin-source-choices">
          {SOURCES.map((value) => (
            <label key={value} className="pin-source">
              <input
                type="radio"
                name="depthSource"
                required={hasDepth}
                checked={hasDepth && draft.depthSource === value}
                onChange={() => onChange({ ...draft, depthSource: value })}
              />
              {text.editor[value]}
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
