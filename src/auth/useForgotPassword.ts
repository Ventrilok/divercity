import { useState } from "react";
import { askPasswordReset } from "../data/session";

export type ForgotStatus = "idle" | "sending" | "sent" | "limited" | "failed";

export function useForgotPassword(): {
  status: ForgotStatus;
  sentTo: string;
  submit: (email: string, captchaToken: string) => Promise<void>;
} {
  const [status, setStatus] = useState<ForgotStatus>("idle");
  const [sentTo, setSentTo] = useState("");

  async function submit(email: string, captchaToken: string) {
    setStatus("sending");
    const result = await askPasswordReset(email, captchaToken);
    setSentTo(email);
    if (result === "sent" || result === "limited") setStatus(result);
    else setStatus("failed");
  }

  return { status, sentTo, submit };
}
