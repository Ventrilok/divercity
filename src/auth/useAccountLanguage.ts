import { useEffect } from "react";
import { savePreference, type Account } from "../data/session";
import { LANGUAGE_CODES } from "../i18n/languages";
import { setLanguage, useLanguage } from "../i18n/text";
import { languageOnSignIn } from "../lib/sign-in-language";

/** At each sign-in, shows the language saved with the account, or saves the one in use when the account has none.
 * Called once, by the top bar: the sign-in page also reads the account and must not settle the language a second time. */
export function useAccountLanguage(account: Account | null | undefined): void {
  const current = useLanguage();
  const userId = account?.userId;
  const saved = account?.language ?? null;
  // Once per account: later changes come from the top bar picker, which saves them itself. Running again on every
  // session update could bring back a language older than the one just picked.
  useEffect(() => {
    if (!userId) return;
    const next = languageOnSignIn(saved, current, LANGUAGE_CODES);
    if ("show" in next) setLanguage(next.show);
    else void savePreference({ language: next.save });
  }, [userId]);
}
