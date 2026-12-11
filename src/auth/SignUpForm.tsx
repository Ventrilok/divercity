import { useState, type FormEvent, type ReactNode } from "react";
import type { NewAccount } from "../data/session";
import { fr } from "../i18n/fr";
import { SignUpFields } from "./SignUpFields";
import { Turnstile } from "./Turnstile";
import { useSignUp, type SignUpStatus } from "./useSignUp";

const SITE_KEY = import.meta.env["VITE_TURNSTILE_SITE_KEY"] ?? "";

const PROBLEMS: Partial<Record<SignUpStatus, string>> = {
  taken: fr.account.taken,
  invalid: fr.account.invalid,
  "name-refused": fr.signUp.nameRefused,
  "weak-password": fr.signUp.weakPassword,
  limited: fr.auth.limited,
  failed: fr.signUp.failed,
};

// These are the pseudonym's: their message sits under that field.
const NAME_PROBLEMS: SignUpStatus[] = ["taken", "invalid", "name-refused"];

type SignUpFormProps = {
  /** The link to sign in instead: the screen makes it, as it knows the addresses. */
  signInLink: ReactNode;
  /** The sentence that sends to the terms of use and the privacy policy, with its links. */
  legal: ReactNode;
};

export function SignUpForm({ signInLink, legal }: SignUpFormProps) {
  const [account, setAccount] = useState<NewAccount>({ displayName: "", email: "", password: "" });
  const [token, setToken] = useState<string | null>(null);
  // A token works once: a new widget is mounted after each send.
  const [widgetRun, setWidgetRun] = useState(0);
  const { status, sentTo, submit } = useSignUp();
  const busy = status === "checking" || status === "sending";
  // Once sent, the form waits to be reopened: pressing again would send nothing new.
  const sendOff = !token || busy || status === "sent";
  const nameError = NAME_PROBLEMS.includes(status);
  const problem = PROBLEMS[status] ?? null;

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    await submit(account, token);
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
        nameProblem={nameError ? problem : null}
      />
      <div role="group" aria-label={fr.auth.captcha}>
        <Turnstile key={widgetRun} siteKey={SITE_KEY} onToken={setToken} />
      </div>
      <p>{legal}</p>
      <button type="submit" className="button-primary" disabled={sendOff}>
        {busy ? fr.signUp.submitting : fr.signUp.submit}
      </button>
      {status === "sent" && <p role="status">{fr.signUp.sent(sentTo)}</p>}
      {problem && !nameError && (
        <p id="sign-up-message" role="alert">
          {problem}
        </p>
      )}
      <p>
        {fr.signUp.haveAccount} {signInLink}
      </p>
    </form>
  );
}
