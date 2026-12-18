import { useState } from "react";
import { text } from "../i18n/text";
import { ProfileRow } from "./ProfileRow";

type ChoiceOption<V extends string> = { value: V; label: string; detail?: string; lang?: string };

type ChoiceRowProps<V extends string> = {
  id: string;
  label: string;
  options: readonly ChoiceOption<V>[];
  value: V;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChoose: (value: V) => void;
};

/**
 * A profile row whose value is one of a short list: picking an option applies it, closes the row and says it is
 * saved, like the pseudonym. Buttons, not radios: arrow keys on radios would pick, and close, at the first press.
 */
export function ChoiceRow<V extends string>(props: ChoiceRowProps<V>) {
  const { id, label, options, value, onOpenChange, onChoose } = props;
  const [saved, setSaved] = useState(false);
  const current = options.find((option) => option.value === value);
  return (
    <>
      <ProfileRow
        id={id}
        label={label}
        summary={current?.label ?? ""}
        open={props.open}
        onOpenChange={(next) => {
          setSaved(false);
          onOpenChange(next);
        }}
      >
        <ul className="choice-list" aria-label={label}>
          {options.map((option) => (
            <li key={option.value}>
              <button
                type="button"
                className="choice-option"
                aria-pressed={option.value === value}
                onClick={() => {
                  onChoose(option.value);
                  setSaved(true);
                  onOpenChange(false);
                }}
              >
                <span className="choice-mark" aria-hidden="true" />
                <span lang={option.lang}>{option.label}</span>
                {option.detail && <span className="choice-detail">{option.detail}</span>}
              </button>
            </li>
          ))}
        </ul>
      </ProfileRow>
      {saved && (
        <p role="status" className="profile-row-note">
          {text.account.choiceSaved}
        </p>
      )}
    </>
  );
}
