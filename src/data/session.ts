import { authFailure, isNewUserRefusal, type AuthFailure } from "./auth-result";
import { supabase } from "./supabase";

export type Account = { userId: string; email: string };

type SessionUser = { id: string; email?: string | undefined } | undefined;

function toAccount(user: SessionUser): Account | null {
  return user ? { userId: user.id, email: user.email ?? "" } : null;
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

export async function sendSignInLink(
  email: string,
  captchaToken: string,
): Promise<"sent" | "failed"> {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin + "/", captchaToken },
  });
  return error ? "failed" : "sent";
}

export type NewAccount = { displayName: string; email: string; password: string };

// The pseudonym travels with the sign-up and is read once, when the database creates the profile.
export async function signUp(
  account: NewAccount,
  captchaToken: string,
): Promise<"sent" | "name-refused" | AuthFailure> {
  try {
    const { error } = await supabase.auth.signUp({
      email: account.email,
      password: account.password,
      options: {
        data: { display_name: account.displayName },
        captchaToken,
        emailRedirectTo: window.location.origin + "/",
      },
    });
    // A known address gets the same answer as a new one: the site never says which addresses have an account.
    if (!error || error.code === "user_already_exists") return "sent";
    // The profile insert is the only database write of a sign-up: when it is refused, the pseudonym is the cause.
    return isNewUserRefusal(error) ? "name-refused" : authFailure(error);
  } catch {
    return "failed";
  }
}
