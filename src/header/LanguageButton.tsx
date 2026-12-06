import { useId, useRef } from "react";
import { fr } from "../i18n/fr";

// A native popover: Escape closes it and gives the focus back to the button.
export function LanguageButton() {
  const menuId = useId();
  const menu = useRef<HTMLDivElement>(null);
  return (
    <div className="language">
      <button
        type="button"
        className="language-button button-secondary"
        aria-label={fr.language.label}
        popoverTarget={menuId}
      >
        {fr.language.button}
      </button>
      <div ref={menu} id={menuId} popover="auto" className="language-menu">
        <button
          type="button"
          className="language-choice"
          aria-pressed="true"
          onClick={() => menu.current?.hidePopover()}
        >
          {fr.language.french}
        </button>
      </div>
    </div>
  );
}
