import { useState, type FormEvent } from "react";
import { sendSignInLink } from "../data/session";
import { fr } from "../i18n/fr";
import { Turnstile } from "./Turnstile";

type Status = "idle" | "sending" | "sent" | "failed";

const SITE_KEY = import.meta.env["VITE_TURNSTILE_SITE_KEY"] ?? "";

type SignInFormProps = { onClose: () => void; message: string | null; onSignUp: () => void };

export function SignInForm({ onClose, message, onSignUp }: SignInFormProps) {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [sentTo, setSentTo] = useState("");
  // A token works once: a new widget is mounted after each send.
  const [widgetRun, setWidgetRun] = useState(0);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    setStatus("sending");
    const result = await sendSignInLink(email, token);
    setSentTo(email);
    setStatus(result);
    setToken(null);
    setWidgetRun((run) => run + 1);
  }

  return (
    <form onSubmit={(event) => void submit(event)}>
      <h2 id="auth-title">{fr.auth.title}</h2>
      {message && <p role="alert">{message}</p>}
      <p>{fr.auth.intro}</p>
      <label htmlFor="sign-in-email">{fr.auth.email}</label>
      <input
        id="sign-in-email"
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
        {status === "sending" ? fr.auth.sending : fr.auth.send}
      </button>
      {status === "sent" && <p role="status">{fr.auth.sent(sentTo)}</p>}
      {status === "failed" && <p role="alert">{fr.auth.failed}</p>}
      <p>
        {fr.auth.noAccount}{" "}
        <button type="button" className="auth-switch" onClick={onSignUp}>
          {fr.auth.createAccount}
        </button>
      </p>
      <button type="button" className="button-secondary" onClick={onClose}>
        {fr.auth.close}
      </button>
    </form>
  );
}
