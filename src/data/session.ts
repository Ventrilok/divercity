import {
  authFailure,
  isNewUserRefusal,
  passwordChangeFailure,
  passwordResetFailure,
  type AuthFailure,
} from "./auth-result";
import { currentLanguage } from "../i18n/text";
import { coordinateFormatOf, type CoordinateFormat } from "../lib/position-format";
import { LAYERS, type MapLayer } from "../lib/map-link";
import { supabase } from "./supabase";

/** `language` is the interface language saved with the account, unchecked: any text, or null when none is saved.
 * `mapView` is the map's default view, null when none or an unknown one is saved. */
export type Account = {
  userId: string;
  email: string;
  language: string | null;
  coordinateFormat: CoordinateFormat;
  mapView: MapLayer | null;
};

type SessionUser =
  { id: string; email?: string | undefined; user_metadata: Record<string, unknown> } | undefined;

function toAccount(user: SessionUser): Account | null {
  if (!user) return null;
  const language = user.user_metadata["language"];
  return {
    userId: user.id,
    email: user.email ?? "",
    language: typeof language === "string" ? language : null,
    coordinateFormat: coordinateFormatOf(user.user_metadata["coordinate_format"]),
    mapView: LAYERS.find((name) => name === user.user_metadata["map_view"]) ?? null,
  };
}

// Reports the current account right away, then at every sign-in or sign-out.
export function watchAccount(onChange: (account: Account | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    onChange(toAccount(session?.user));
  });
  return () => data.subscription.unsubscribe();
}

// This device only: the diver's other devices stay signed in.
export async function signOut(): Promise<void> {
  await supabase.auth.signOut({ scope: "local" });
}

export async function signInWithPassword(
  email: string,
  password: string,
  captchaToken: string,
): Promise<"signed-in" | AuthFailure> {
  try {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
      options: { captchaToken },
    });
    return error ? authFailure(error) : "signed-in";
  } catch {
    return "failed";
  }
}

export async function resendConfirmation(
  email: string,
  captchaToken: string,
): Promise<"sent" | AuthFailure> {
  try {
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: window.location.origin + "/", captchaToken },
    });
    return error ? authFailure(error) : "sent";
  } catch {
    return "failed";
  }
}

// A right code confirms the address and signs the diver in.
export async function verifyEmailCode(
  email: string,
  code: string,
): Promise<"verified" | AuthFailure> {
  try {
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    return error ? authFailure(error) : "verified";
  } catch {
    return "failed";
  }
}

export type NewAccount = { displayName: string; email: string; password: string };

// The pseudonym travels with the sign-up and is read once, when the database creates the profile. The language picks
// the language of the e-mails, in the templates.
export async function signUp(
  account: NewAccount,
  captchaToken: string,
): Promise<"sent" | "exists" | "name-refused" | AuthFailure> {
  try {
    const { data, error } = await supabase.auth.signUp({
      email: account.email,
      password: account.password,
      options: {
        data: { display_name: account.displayName, language: currentLanguage() },
        captchaToken,
        emailRedirectTo: window.location.origin + "/",
      },
    });
    // The owner chose to tell a known address apart. The local stack refuses it; the hosted one answers with a user
    // that has no identity, to hide it from callers that do not look.
    if (error?.code === "user_already_exists" || data.user?.identities?.length === 0)
      return "exists";
    if (!error) return "sent";
    // The profile insert is the only database write of a sign-up: when it is refused, the pseudonym is the cause.
    return isNewUserRefusal(error) ? "name-refused" : authFailure(error);
  } catch {
    return "failed";
  }
}

export async function askPasswordReset(
  email: string,
  captchaToken: string,
): Promise<"sent" | AuthFailure> {
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/",
      captchaToken,
    });
    return error ? passwordResetFailure(error) : "sent";
  } catch {
    return "failed";
  }
}

type Preference =
  { language: string } | { coordinate_format: CoordinateFormat } | { map_view: MapLayer };

// Kept with the account, so the diver's other devices follow. Silent on failure: the choice still applies here.
export async function savePreference(preference: Preference): Promise<void> {
  try {
    await supabase.auth.updateUser({ data: preference });
  } catch {
    // Offline: the account keeps its previous choice.
  }
}

// The diver is signed in by the reset link: the new password applies to that session's account.
export async function setNewPassword(password: string): Promise<"saved" | AuthFailure> {
  try {
    const { error } = await supabase.auth.updateUser({ password });
    return error ? authFailure(error) : "saved";
  } catch {
    return "failed";
  }
}

// A signed-in diver proves the account is theirs with the current password; the server checks it.
export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<"saved" | "wrong-password" | AuthFailure> {
  try {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
      current_password: currentPassword,
    });
    return error ? passwordChangeFailure(error) : "saved";
  } catch {
    return "failed";
  }
}

// The server drops every session of the account; the local one is cleared even if the logout call is refused.
export async function deleteMyAccount(): Promise<"deleted" | "failed"> {
  try {
    const { error } = await supabase.rpc("delete_my_account");
    if (error) return "failed";
    await supabase.auth.signOut({ scope: "local" });
    return "deleted";
  } catch {
    return "failed";
  }
}
