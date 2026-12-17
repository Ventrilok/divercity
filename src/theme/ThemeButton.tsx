import { useId, useRef } from "react";
import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";
import { useThemeChoice } from "./theme-store";
import { ThemeChoices } from "./ThemeChoices";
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
        aria-label={text.theme.label(text.theme.choices[choice])}
        popoverTarget={menuId}
      >
        {/* The icon of the theme drawn now, which in automatic mode is the device's. */}
        <Icon name="sun" className="theme-icon-light" />
        <Icon name="moon" className="theme-icon-dark" />
      </button>
      <div ref={menu} id={menuId} popover="auto" className="header-menu theme-menu">
        <ThemeChoices onChosen={() => menu.current?.hidePopover()} />
      </div>
    </div>
  );
}
