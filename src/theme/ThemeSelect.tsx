import { text } from "../i18n/text";
import { THEME_CHOICES } from "../lib/theme-choice";
import { setThemeChoice, useThemeChoice } from "./theme-store";

/** Automatique, Clair or Sombre, in a list that applies the choice at once. */
export function ThemeSelect() {
  return (
    <select
      aria-label={text.theme.heading}
      value={useThemeChoice()}
      onChange={(event) => {
        const chosen = THEME_CHOICES.find((choice) => choice === event.target.value);
        if (chosen) setThemeChoice(chosen);
      }}
    >
      {THEME_CHOICES.map((choice) => (
        <option key={choice} value={choice}>
          {text.theme.label(text.theme.choices[choice])}
        </option>
      ))}
    </select>
  );
}
