import { useId, useRef } from "react";
import { LANGUAGE_CODES, LANGUAGE_DETAILS, type Language } from "../i18n/languages";
import { text, useLanguage } from "../i18n/text";
import { Icon } from "../ui/Icon";
import { LanguageChoice } from "./LanguageChoice";
import "./language-menu.css";

// A native popover: Escape closes it and gives the focus back to the button. A list above the button from
// 768 px, a sheet at the bottom of the screen below.
export function LanguageButton({ onChoose }: { onChoose: (language: Language) => void }) {
  const menuId = useId();
  const headingId = useId();
  const menu = useRef<HTMLDivElement>(null);
  const current = useLanguage();
  const choose = (language: Language) => {
    onChoose(language);
    menu.current?.hidePopover();
  };
  return (
    <div className="language">
      <button
        type="button"
        className="language-button"
        aria-label={text.language.label}
        popoverTarget={menuId}
      >
        <Icon name="globe" className="language-globe" />
        <span className="language-name">{LANGUAGE_DETAILS[current].name}</span>
        <Icon name="chevronDown" className="language-chevron" />
      </button>
      <div ref={menu} id={menuId} popover="auto" className="language-menu">
        <div className="language-menu-head">
          <h2 id={headingId} className="language-menu-title">
            {text.language.heading}
          </h2>
          <button
            type="button"
            className="language-close"
            aria-label={text.language.close}
            popoverTarget={menuId}
            popoverTargetAction="hide"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="language-list" role="group" aria-labelledby={headingId}>
          {LANGUAGE_CODES.map((language) => (
            <LanguageChoice
              key={language}
              language={language}
              current={language === current}
              onChoose={() => choose(language)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
