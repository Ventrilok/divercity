export type AuthFailure =
  | "wrong-credentials"
  | "not-confirmed"
  | "wrong-code"
  | "same-password"
  | "weak-password"
  | "limited"
  | "failed";

export function authFailure(error: {
  code?: string | undefined;
  status?: number | undefined;
}): AuthFailure {
  if (error.code === "invalid_credentials") return "wrong-credentials";
  if (error.code === "email_not_confirmed") return "not-confirmed";
  // The server gives one answer for a mistyped code and an expired one.
  if (error.code === "otp_expired") return "wrong-code";
  if (error.code === "same_password") return "same-password";
  if (error.code === "weak_password") return "weak-password";
  if (error.status === 429 || error.code?.startsWith("over_")) return "limited";
  return "failed";
}

const SERVER_ERROR = 500;
const INTEGRITY_VIOLATION_CLASS = "23";

// GoTrue answers 500 when the profile insert behind a sign-up is refused: with the database's own error code (class
// 23, a unique or check violation) on the local stack, with "Database error saving new user" on others. Any other
// 500 (mailer down, outage) is not the pseudonym's fault.
export function isNewUserRefusal(error: {
  status?: number | undefined;
  code?: string | undefined;
  message?: string | undefined;
}): boolean {
  if (error.status !== SERVER_ERROR) return false;
  return (
    error.code?.startsWith(INTEGRITY_VIOLATION_CLASS) === true ||
    error.message === "Database error saving new user"
  );
}

// The per-address mail limit only hits an address that was sent a link seconds ago, so « sent » is still true:
// showing it keeps a known address indistinguishable from an unknown one.
export function passwordResetFailure(error: {
  code?: string | undefined;
  status?: number | undefined;
}): "sent" | AuthFailure {
  return error.code === "over_email_send_rate_limit" ? "sent" : authFailure(error);
}

// The auth server checks the current password itself (`require_current_password`); it exempts a session opened by a
// recovery link or an e-mailed code.
export function passwordChangeFailure(error: {
  code?: string | undefined;
  status?: number | undefined;
}): "wrong-password" | AuthFailure {
  return error.code === "current_password_invalid" ? "wrong-password" : authFailure(error);
}
