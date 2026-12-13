import { useState } from "react";
import type { AuthFailure } from "../data/auth-result";
import { resendConfirmation, signInWithPassword } from "../data/session";

export type SignInStatus = "idle" | "sending" | "resent" | AuthFailure;

export function useSignIn(): {
  status: SignInStatus;
  // The address that was refused as unconfirmed: « Renvoyer » targets it, whatever the field holds by then.
  unconfirmedEmail: string;
  submit: (email: string, password: string, captchaToken: string) => Promise<void>;
  resend: (email: string, captchaToken: string) => Promise<void>;
  /** From the code step back to the sign-in form. */
  back: () => void;
} {
  const [status, setStatus] = useState<SignInStatus>("idle");
  const [unconfirmedEmail, setUnconfirmedEmail] = useState("");

  async function submit(email: string, password: string, captchaToken: string) {
    setStatus("sending");
    const result = await signInWithPassword(email, password, captchaToken);
    // A signed-in diver closes the dialog: the account appearing is the only feedback needed.
    if (result === "not-confirmed") setUnconfirmedEmail(email);
    setStatus(result === "signed-in" ? "idle" : result);
  }

  async function resend(email: string, captchaToken: string) {
    setStatus("sending");
    const result = await resendConfirmation(email, captchaToken);
    setStatus(result === "sent" ? "resent" : result);
  }

  return { status, unconfirmedEmail, submit, resend, back: () => setStatus("idle") };
}
