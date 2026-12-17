/**
 * What signing in does to the interface language: show the one saved with the account when it is on offer, else keep
 * the one in use and save it with the account.
 */
export function languageOnSignIn<L extends string>(
  saved: string | null,
  current: L,
  available: readonly L[],
): { show: L } | { save: L } {
  const offered = available.find((language) => language === saved);
  return offered ? { show: offered } : { save: current };
}
