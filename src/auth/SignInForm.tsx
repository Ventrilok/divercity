import { useState, type FormEvent, type ReactNode } from "react";
import { text } from "../i18n/text";
import { StepTitle } from "./StepTitle";
import { CodeForm } from "./CodeForm";
import { ResendButton } from "./ResendButton";
import { SignInFields } from "./SignInFields";
import { SignInLinks } from "./SignInLinks";
import { Turnstile } from "./Turnstile";
import { useSignIn, type SignInStatus } from "./useSignIn";

const SITE_KEY = import.meta.env["VITE_TURNSTILE_SITE_KEY"] ?? "";

const problems = (): Partial<Record<SignInStatus, string>> => ({
  "wrong-credentials": text.auth.wrongCredentials,
  "not-confirmed": text.auth.notConfirmed,
  limited: text.auth.limited,
  failed: text.auth.failed,
});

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
        backText={text.forgot.back}
        onBack={back}
      />
    );

  return (
    <form onSubmit={signIn}>
      <StepTitle>{text.auth.title}</StepTitle>
      {message && <p role="alert">{message}</p>}
      <SignInFields email={email} password={password} onEmail={setEmail} onPassword={setPassword} />
      <div role="group" aria-label={text.auth.captcha}>
        <Turnstile key={widgetRun} siteKey={SITE_KEY} onToken={setToken} />
      </div>
      <button type="submit" className="button-primary" disabled={!token || status === "sending"}>
        {status === "sending" ? text.auth.submitting : text.auth.submit}
      </button>
      {problems()[status] && <p role="alert">{problems()[status]}</p>}
      {status === "not-confirmed" && (
        <ResendButton
          ready={token !== null}
          onResend={() => void used((captchaToken) => resend(unconfirmedEmail, captchaToken))}
          text={text.auth.resend}
        />
      )}
      <SignInLinks forgot={forgotLink} signUp={signUpLink} />
    </form>
  );
}
