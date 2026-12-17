import { useId, useRef } from "react";
import { LANGUAGE_CODES, LANGUAGE_DETAILS, type Language } from "../i18n/languages";
import { setLanguage, text, useLanguage } from "../i18n/text";
import { Icon } from "../ui/Icon";

// A native popover: Escape closes it and gives the focus back to the button.
export function LanguageButton() {
  const menuId = useId();
  const menu = useRef<HTMLDivElement>(null);
  const current = useLanguage();
  const choose = (language: Language) => {
    setLanguage(language);
    menu.current?.hidePopover();
  };
  return (
    <div className="language">
      <button
        type="button"
        className="language-button button-secondary"
        aria-label={text.language.label}
        popoverTarget={menuId}
      >
        <Icon name="globe" className="language-globe" />
        {text.language.button}
        <Icon name="chevronDown" className="language-chevron" />
      </button>
      <div ref={menu} id={menuId} popover="auto" className="header-menu language-menu">
        {LANGUAGE_CODES.map((language) => (
          <button
            key={language}
            type="button"
            className="header-menu-choice"
            aria-pressed={language === current}
            // Each name is in its own language, read out as such.
            lang={language}
            onClick={() => choose(language)}
          >
            {LANGUAGE_DETAILS[language].name}
          </button>
        ))}
      </div>
    </div>
  );
}
