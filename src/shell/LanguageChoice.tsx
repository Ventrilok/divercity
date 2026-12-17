import { LANGUAGE_DETAILS, type Language } from "../i18n/languages";
import { text } from "../i18n/text";
import "./language-choice.css";

/** One language of the picker: its code, its name in its own language, and in the interface's language under it. */
export function LanguageChoice(props: {
  language: Language;
  current: boolean;
  onChoose: () => void;
}) {
  const { language } = props;
  return (
    <button
      type="button"
      className="language-choice"
      aria-pressed={props.current}
      onClick={props.onChoose}
    >
      <span className="language-code" aria-hidden="true">
        {language.toUpperCase()}
      </span>
      <span className="language-names">
        {/* Each name is in its own language, read out as such. */}
        <span lang={language} className="language-native">
          {LANGUAGE_DETAILS[language].name}
        </span>
        <span className="language-translated">{text.language.names[language]}</span>
      </span>
    </button>
  );
}
