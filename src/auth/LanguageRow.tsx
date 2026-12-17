import { saveLanguage } from "../data/session";
import { LANGUAGE_CODES, LANGUAGE_DETAILS } from "../i18n/languages";
import { setLanguage, text, useLanguage } from "../i18n/text";
import { ProfileRow } from "../ui/ProfileRow";

// Applies at once and goes with the account, like the top bar picker.
export function LanguageRow() {
  const language = useLanguage();
  return (
    <ProfileRow label={text.language.heading} htmlFor="account-language">
      <select
        id="account-language"
        value={language}
        onChange={(event) => {
          const chosen = LANGUAGE_CODES.find((code) => code === event.target.value);
          if (!chosen) return;
          setLanguage(chosen);
          void saveLanguage(chosen);
        }}
      >
        {LANGUAGE_CODES.map((code) => (
          <option key={code} value={code} lang={code}>
            {LANGUAGE_DETAILS[code].name}
          </option>
        ))}
      </select>
    </ProfileRow>
  );
}
