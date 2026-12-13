import { useState, type FormEvent, type ReactNode } from "react";
import type { NewAccount } from "../data/session";
import { fr } from "../i18n/fr";
import { SignUpFields } from "./SignUpFields";
import { SignUpMessage } from "./SignUpMessage";
import { Turnstile } from "./Turnstile";
import { useSignUp, type SignUpStatus } from "./useSignUp";

const SITE_KEY = import.meta.env["VITE_TURNSTILE_SITE_KEY"] ?? "";

const PROBLEMS: Partial<Record<SignUpStatus, string>> = {
  taken: fr.account.taken,
  invalid: fr.account.invalid,
  "name-refused": fr.signUp.nameRefused,
  mismatch: fr.signUp.passwordMismatch,
  "weak-password": fr.signUp.weakPassword,
  limited: fr.auth.limited,
  failed: fr.signUp.failed,
};

// These are the pseudonym's: their message sits under that field.
const NAME_PROBLEMS: SignUpStatus[] = ["taken", "invalid", "name-refused"];

// Each message sits under what it is about: the pseudonym, the password confirmation, or the whole form.
function problemsOf(status: SignUpStatus) {
  const problem = PROBLEMS[status] ?? null;
  if (NAME_PROBLEMS.includes(status)) return { name: problem, password: null, form: null };
  if (status === "mismatch") return { name: null, password: problem, form: null };
  return { name: null, password: null, form: problem };
}

type SignUpFormProps = {
  /** The links to sign in or get a new password instead: the screen makes them, as it knows the addresses. */
  signInLink: ReactNode;
  forgotLink: ReactNode;
  /** The sentence that sends to the terms of use and the privacy policy, with its links. */
  legal: ReactNode;
};

export function SignUpForm({ signInLink, forgotLink, legal }: SignUpFormProps) {
  const [account, setAccount] = useState<NewAccount>({ displayName: "", email: "", password: "" });
  const [passwordAgain, setPasswordAgain] = useState("");
  const [token, setToken] = useState<string | null>(null);
  // A token works once: a new widget is mounted after each send.
  const [widgetRun, setWidgetRun] = useState(0);
  const { status, sentTo, submit } = useSignUp();
  const busy = status === "checking" || status === "sending";
  // Once sent, the form waits to be reopened: pressing again would send nothing new.
  const sendOff = !token || busy || status === "sent";
  const problems = problemsOf(status);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    await submit(account, passwordAgain, token);
    setToken(null);
    setWidgetRun((run) => run + 1);
  }

  return (
    <form onSubmit={(event) => void send(event)}>
      <h2 id="auth-title" tabIndex={-1}>
        {fr.signUp.title}
      </h2>
      <SignUpFields
        values={account}
        onChange={setAccount}
        nameProblem={problems.name}
        passwordAgain={passwordAgain}
        onPasswordAgain={setPasswordAgain}
        passwordProblem={problems.password}
      />
      <div role="group" aria-label={fr.auth.captcha}>
        <Turnstile key={widgetRun} siteKey={SITE_KEY} onToken={setToken} />
      </div>
      <p>{legal}</p>
      <button type="submit" className="button-primary" disabled={sendOff}>
        {busy ? fr.signUp.submitting : fr.signUp.submit}
      </button>
      {status === "sent" && <p role="status">{fr.signUp.sent(sentTo)}</p>}
      <SignUpMessage
        problem={problems.form}
        exists={status === "exists"}
        signInLink={signInLink}
        forgotLink={forgotLink}
      />
      <p>
        {fr.signUp.haveAccount} {signInLink}
      </p>
    </form>
  );
}
