import { savePreference } from "../data/session";
import { LANGUAGE_CODES, LANGUAGE_DETAILS } from "../i18n/languages";
import { setLanguage, text, useLanguage } from "../i18n/text";
import { ChoiceRow } from "../ui/ChoiceRow";

type LanguageRowProps = { open: boolean; onOpenChange: (open: boolean) => void };

// Applies at once and goes with the account, like the top bar picker, which also names each language both ways.
export function LanguageRow({ open, onOpenChange }: LanguageRowProps) {
  const language = useLanguage();
  const options = LANGUAGE_CODES.map((code) => ({
    value: code,
    label: LANGUAGE_DETAILS[code].name,
    lang: code,
    detail: text.language.names[code],
  }));
  return (
    <ChoiceRow
      id="language"
      label={text.language.heading}
      options={options}
      value={language}
      open={open}
      onOpenChange={onOpenChange}
      onChoose={(chosen) => {
        setLanguage(chosen);
        void savePreference({ language: chosen });
      }}
    />
  );
}
