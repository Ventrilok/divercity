import { useState, type FormEvent, type ReactNode } from "react";
import { fr } from "../i18n/fr";
import { StepTitle } from "./StepTitle";
import { CodeForm } from "./CodeForm";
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
  /** Called just before the e-mailed code is checked: a right one signs the diver in. */
  onVerify: () => void;
};

export function SignInForm({ message, forgotLink, signUpLink, onVerify }: SignInFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState<string | null>(null);
  // A token works once: a new widget is mounted after each send.
  const [widgetRun, setWidgetRun] = useState(0);
  const { status, unconfirmedEmail, submit, resend, back } = useSignIn();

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

  if (status === "resent")
    return (
      <CodeForm
        email={unconfirmedEmail}
        onVerify={onVerify}
        backText={fr.forgot.back}
        onBack={back}
      />
    );

  return (
    <form onSubmit={signIn}>
      <StepTitle>{fr.auth.title}</StepTitle>
      {message && <p role="alert">{message}</p>}
      <SignInFields email={email} password={password} onEmail={setEmail} onPassword={setPassword} />
      <div role="group" aria-label={fr.auth.captcha}>
        <Turnstile key={widgetRun} siteKey={SITE_KEY} onToken={setToken} />
      </div>
      <button type="submit" className="button-primary" disabled={!token || status === "sending"}>
        {status === "sending" ? fr.auth.submitting : fr.auth.submit}
      </button>
      {PROBLEMS[status] && <p role="alert">{PROBLEMS[status]}</p>}
      {status === "not-confirmed" && (
        <ResendButton
          ready={token !== null}
          onResend={() => void used((captchaToken) => resend(unconfirmedEmail, captchaToken))}
          text={fr.auth.resend}
        />
      )}
      <SignInLinks forgot={forgotLink} signUp={signUpLink} />
    </form>
  );
}
