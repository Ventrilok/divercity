// Supabase redirects to "/#error=...&error_code=..." when a sign-in link is expired or already used.
export function hasSignInLinkError(hash: string): boolean {
  return new URLSearchParams(hash.replace(/^#/, "")).has("error");
}
