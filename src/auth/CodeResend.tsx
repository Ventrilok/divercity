import { useState } from "react";
import { text } from "../i18n/text";
import { ResendButton } from "./ResendButton";
import { Turnstile } from "./Turnstile";

const SITE_KEY = import.meta.env["VITE_TURNSTILE_SITE_KEY"] ?? "";

type CodeResendProps = { busy: boolean; onResend: (captchaToken: string) => Promise<void> };

export function CodeResend({ busy, onResend }: CodeResendProps) {
  const [token, setToken] = useState<string | null>(null);
  // A token works once: a new widget is mounted after each send.
  const [widgetRun, setWidgetRun] = useState(0);

  async function sendAgain() {
    if (!token) return;
    await onResend(token);
    setToken(null);
    setWidgetRun((run) => run + 1);
  }

  return (
    <>
      <div role="group" aria-label={text.auth.captcha}>
        <Turnstile key={widgetRun} siteKey={SITE_KEY} onToken={setToken} />
      </div>
      <ResendButton
        ready={token !== null && !busy}
        onResend={() => void sendAgain()}
        text={text.code.resend}
      />
    </>
  );
}
