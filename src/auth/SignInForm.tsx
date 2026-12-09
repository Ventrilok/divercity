import { useState, type FormEvent, type ReactNode } from "react";
import { fr } from "../i18n/fr";
import { ResendButton } from "./ResendButton";
import { SignInFields } from "./SignInFields";
import { SignInLinks } from "./SignInLinks";
import { Turnstile } from "./Turnstile";
import { useSignIn, type SignInStatus } from "./useSignIn";

const SITE_KEY = import.meta.env["VITE_TURNSTILE_SITE_KEY"] ?? "";

const PROBLEMS: Partial<Record<SignInStatus, string>> = {
  "wrong-credentials": fr.auth.wrongCredentials,
  "not-confirmed": fr.auth.notConfirmed,
  limited: fr.auth.limited,
  failed: fr.auth.failed,
};

type SignInFormProps = {
  message: string | null;
  /** The links to the other account pages: the screen makes them, as it knows the addresses. */
  forgotLink: ReactNode;
  signUpLink: ReactNode;
};

export function SignInForm({ message, forgotLink, signUpLink }: SignInFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState<string | null>(null);
  // A token works once: a new widget is mounted after each send.
  const [widgetRun, setWidgetRun] = useState(0);
  const { status, unconfirmedEmail, submit, resend } = useSignIn();
  const problem = PROBLEMS[status] ?? null;

  async function used(send: (captchaToken: string) => Promise<void>) {
    if (!token) return;
    await send(token);
    setToken(null);
    setWidgetRun((run) => run + 1);
  }

  function signIn(event: FormEvent) {
    event.preventDefault();
    void used((captchaToken) => submit(email, password, captchaToken));
  }

  return (
    <form onSubmit={signIn}>
      <h2 id="auth-title" tabIndex={-1}>
        {fr.auth.title}
      </h2>
      {message && <p role="alert">{message}</p>}
      <SignInFields email={email} password={password} onEmail={setEmail} onPassword={setPassword} />
      <div role="group" aria-label={fr.auth.captcha}>
        <Turnstile key={widgetRun} siteKey={SITE_KEY} onToken={setToken} />
      </div>
      <button type="submit" className="button-primary" disabled={!token || status === "sending"}>
        {status === "sending" ? fr.auth.submitting : fr.auth.submit}
      </button>
      {problem && <p role="alert">{problem}</p>}
      {status === "not-confirmed" && (
        <ResendButton
          ready={token !== null}
          onResend={() => void used((captchaToken) => resend(unconfirmedEmail, captchaToken))}
        />
      )}
      {status === "resent" && <p role="status">{fr.auth.resent(unconfirmedEmail)}</p>}
      <SignInLinks forgot={forgotLink} signUp={signUpLink} />
    </form>
  );
}
