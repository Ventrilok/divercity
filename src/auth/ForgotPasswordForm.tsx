import { useState, type FormEvent } from "react";
import { fr } from "../i18n/fr";
import { Turnstile } from "./Turnstile";
import { useForgotPassword } from "./useForgotPassword";

const SITE_KEY = import.meta.env["VITE_TURNSTILE_SITE_KEY"] ?? "";

type ForgotPasswordFormProps = { onClose: () => void; onSignIn: () => void };

export function ForgotPasswordForm({ onClose, onSignIn }: ForgotPasswordFormProps) {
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
      <h2 id="auth-title">{fr.forgot.title}</h2>
      <p>{fr.forgot.intro}</p>
      <label htmlFor="forgot-email">{fr.forgot.email}</label>
      <input
        id="forgot-email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <div role="group" aria-label={fr.auth.captcha}>
        <Turnstile key={widgetRun} siteKey={SITE_KEY} onToken={setToken} />
      </div>
      <button type="submit" className="button-primary" disabled={!token || status === "sending"}>
        {status === "sending" ? fr.forgot.sending : fr.forgot.submit}
      </button>
      {status === "sent" && <p role="status">{fr.forgot.sent(sentTo)}</p>}
      {status === "limited" && <p role="alert">{fr.auth.limited}</p>}
      {status === "failed" && <p role="alert">{fr.forgot.failed}</p>}
      <button type="button" className="auth-switch" onClick={onSignIn}>
        {fr.forgot.back}
      </button>
      <button type="button" className="button-secondary" onClick={onClose}>
        {fr.auth.close}
      </button>
    </form>
  );
}
