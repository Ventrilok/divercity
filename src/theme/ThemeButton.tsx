import { useId, useRef } from "react";
import { fr } from "../i18n/fr";
import { THEME_CHOICES } from "../lib/theme-choice";
import { Icon } from "../ui/Icon";
import { setThemeChoice, useThemeChoice } from "./theme-store";
import "./theme.css";

// A native popover, like the language menu: Escape closes it and gives the focus back to the button.
export function ThemeButton() {
  const menuId = useId();
  const menu = useRef<HTMLDivElement>(null);
  const choice = useThemeChoice();
  return (
    <div className="theme">
      <button
        type="button"
        className="theme-button button-secondary"
        aria-label={fr.theme.label(fr.theme.choices[choice])}
        popoverTarget={menuId}
      >
        {/* The icon of the theme drawn now, which in automatic mode is the device's. */}
        <Icon name="sun" className="theme-icon-light" />
        <Icon name="moon" className="theme-icon-dark" />
      </button>
      <div ref={menu} id={menuId} popover="auto" className="header-menu theme-menu">
        {THEME_CHOICES.map((option) => (
          <button
            key={option}
            type="button"
            className="header-menu-choice"
            aria-pressed={option === choice}
            onClick={() => {
              setThemeChoice(option);
              menu.current?.hidePopover();
            }}
          >
            {fr.theme.choices[option]}
          </button>
        ))}
      </div>
    </div>
  );
}
