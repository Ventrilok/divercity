import { text } from "../i18n/text";
import { THEME_CHOICES } from "../lib/theme-choice";
import { setThemeChoice, useThemeChoice } from "./theme-store";

/** Automatique, Clair and Sombre, the chosen one pressed: in the theme menu, and in the phone menu. */
export function ThemeChoices({ onChosen }: { onChosen?: () => void }) {
  const choice = useThemeChoice();
  return (
    <>
      {THEME_CHOICES.map((option) => (
        <button
          key={option}
          type="button"
          className="header-menu-choice"
          aria-pressed={option === choice}
          onClick={() => {
            setThemeChoice(option);
            onChosen?.();
          }}
        >
          {text.theme.choices[option]}
        </button>
      ))}
    </>
  );
}
