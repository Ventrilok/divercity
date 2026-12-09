export type ThemeChoice = "auto" | "light" | "dark";
export type Theme = "light" | "dark";

export const THEME_CHOICES: readonly ThemeChoice[] = ["auto", "light", "dark"];

/** A stored choice, or « auto » when nothing valid is stored. */
export function parseThemeChoice(stored: string | null): ThemeChoice {
  return THEME_CHOICES.find((choice) => choice === stored) ?? "auto";
}

/** The theme to draw: the diver's choice, or the device's when the choice is « auto ». */
export function resolveTheme(choice: ThemeChoice, deviceDark: boolean): Theme {
  if (choice === "auto") return deviceDark ? "dark" : "light";
  return choice;
}
