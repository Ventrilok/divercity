import { useState, type FormEvent, type ReactNode } from "react";
import { text } from "../i18n/text";
import { StepTitle } from "./StepTitle";
import { Turnstile } from "./Turnstile";
import { useForgotPassword } from "./useForgotPassword";

const SITE_KEY = import.meta.env["VITE_TURNSTILE_SITE_KEY"] ?? "";

/** The way back to the sign-in page: the screen makes it, as it knows the addresses. */
type ForgotPasswordFormProps = { signInLink: ReactNode };

export function ForgotPasswordForm({ signInLink }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState<string | null>(null);
  // A token works once: a new widget is mounted after each send.
  const [widgetRun, setWidgetRun] = useState(0);
  const { status, sentTo, submit } = useForgotPassword();

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    await submit(email, token);
    setToken(null);
    setWidgetRun((run) => run + 1);
  }

  return (
    <form onSubmit={(event) => void send(event)}>
      <StepTitle>{text.forgot.title}</StepTitle>
      <p>{text.forgot.intro}</p>
      <label htmlFor="forgot-email">{text.forgot.email}</label>
      <input
        id="forgot-email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <div role="group" aria-label={text.auth.captcha}>
        <Turnstile key={widgetRun} siteKey={SITE_KEY} onToken={setToken} />
      </div>
      <button type="submit" className="button-primary" disabled={!token || status === "sending"}>
        {status === "sending" ? text.forgot.sending : text.forgot.submit}
      </button>
      {status === "sent" && <p role="status">{text.forgot.sent(sentTo)}</p>}
      {status === "limited" && <p role="alert">{text.auth.limited}</p>}
      {status === "failed" && <p role="alert">{text.forgot.failed}</p>}
      {signInLink}
    </form>
  );
}
