// Supabase redirects to "/#access_token=...&type=recovery" when a diver opens the link of a password reset.
export function isPasswordRecoveryLink(hash: string): boolean {
  const parameters = new URLSearchParams(hash.replace(/^#/, ""));
  return parameters.get("type") === "recovery" && !parameters.has("error");
}
