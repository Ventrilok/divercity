import { text } from "../i18n/text";
import type { SeenChoice } from "./seen-filter";

export type SeenFilterProps = {
  choice: SeenChoice;
  /** The choices offered. */
  choices: readonly SeenChoice[];
  onChange: (choice: SeenChoice) => void;
};

/** The pins divers have seen, or not. */
export function SeenFilter({ choice, choices, onChange }: SeenFilterProps) {
  const { seen, seenChoices } = text.pinsPage;
  return (
    <label className="pins-sort">
      {seen}
      <select
        value={choice}
        onChange={(event) => {
          const chosen = choices.find((one) => one === event.target.value);
          if (chosen) onChange(chosen);
        }}
      >
        {choices.map((one) => (
          <option key={one} value={one}>
            {seenChoices[one]}
          </option>
        ))}
      </select>
    </label>
  );
}
