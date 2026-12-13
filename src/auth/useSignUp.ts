import { useState } from "react";
import type { AuthFailure } from "../data/auth-result";
import { isDisplayNameTaken } from "../data/profiles";
import { signUp, type NewAccount } from "../data/session";
import { displayNameProblem } from "../lib/display-name";

export type SignUpStatus =
  | "idle"
  | "checking"
  | "sending"
  | "sent"
  | "exists"
  | "mismatch"
  | "taken"
  | "invalid"
  | "name-refused"
  | AuthFailure;

/** What the sign-up form holds: the new account, and the password typed a second time. */
export type SignUpValues = NewAccount & { passwordAgain: string };

export function useSignUp(): {
  status: SignUpStatus;
  sentTo: string;
  submit: (values: SignUpValues, captchaToken: string) => Promise<void>;
  /** Back to the filled form, to change the address. */
  edit: () => void;
} {
  const [status, setStatus] = useState<SignUpStatus>("idle");
  const [sentTo, setSentTo] = useState("");

  async function submit({ passwordAgain, ...account }: SignUpValues, captchaToken: string) {
    if (account.password !== passwordAgain) return setStatus("mismatch");
    const displayName = account.displayName.trim();
    if (displayNameProblem(displayName)) return setStatus("invalid");
    setStatus("checking");
    const taken = await isDisplayNameTaken(displayName);
    if (taken !== false) return setStatus(taken ? "taken" : "failed");
    setStatus("sending");
    setSentTo(account.email);
    setStatus(await signUp({ ...account, displayName }, captchaToken));
  }

  return { status, sentTo, submit, edit: () => setStatus("idle") };
}
