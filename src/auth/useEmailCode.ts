import { useState } from "react";
import type { AuthFailure } from "../data/auth-result";
import { resendConfirmation, verifyEmailCode } from "../data/session";

export type EmailCodeStatus = "idle" | "checking" | "sending" | "resent" | AuthFailure;

// Codes are 6 digits by default; the hosted project may be set up to 10.
const CODE = /^\d{6,10}$/;

export function useEmailCode(email: string): {
  status: EmailCodeStatus;
  verify: (typed: string) => Promise<void>;
  resend: (captchaToken: string) => Promise<void>;
} {
  const [status, setStatus] = useState<EmailCodeStatus>("idle");

  async function verify(typed: string) {
    // A code pasted from the e-mail may carry spaces.
    const code = typed.replace(/\s/g, "");
    if (!CODE.test(code)) return setStatus("wrong-code");
    setStatus("checking");
    const result = await verifyEmailCode(email, code);
    // Verified, the diver is signed in: the screen shows the welcome.
    setStatus(result === "verified" ? "idle" : result);
  }

  async function resend(captchaToken: string) {
    setStatus("sending");
    const result = await resendConfirmation(email, captchaToken);
    setStatus(result === "sent" ? "resent" : result);
  }

  return { status, verify, resend };
}
