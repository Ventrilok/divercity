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
