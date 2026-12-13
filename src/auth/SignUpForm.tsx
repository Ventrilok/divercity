import { useState, type FormEvent, type ReactNode } from "react";
import { fr } from "../i18n/fr";
import { StepTitle } from "./StepTitle";
import { CodeForm } from "./CodeForm";
import { SignUpFields } from "./SignUpFields";
import { SignUpMessage } from "./SignUpMessage";
import { Turnstile } from "./Turnstile";
import { useSignUp, type SignUpStatus, type SignUpValues } from "./useSignUp";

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

const EMPTY: SignUpValues = { displayName: "", email: "", password: "", passwordAgain: "" };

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
  /** Called just before the e-mailed code is checked: a right one signs the diver in. */
  onVerify: () => void;
};

export function SignUpForm({ signInLink, forgotLink, legal, onVerify }: SignUpFormProps) {
  const [values, setValues] = useState(EMPTY);
  const [token, setToken] = useState<string | null>(null);
  // A token works once: a new widget is mounted after each send.
  const [widgetRun, setWidgetRun] = useState(0);
  const { status, sentTo, submit, edit } = useSignUp();
  const busy = status === "checking" || status === "sending";
  const problems = problemsOf(status);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    await submit(values, token);
    setToken(null);
    setWidgetRun((run) => run + 1);
  }

  if (status === "sent")
    return (
      <CodeForm email={sentTo} onVerify={onVerify} backText={fr.signUp.changeEmail} onBack={edit} />
    );

  return (
    <form onSubmit={(event) => void send(event)}>
      <StepTitle>{fr.signUp.title}</StepTitle>
      <SignUpFields
        values={values}
        onChange={setValues}
        nameProblem={problems.name}
        passwordProblem={problems.password}
      />
      <div role="group" aria-label={fr.auth.captcha}>
        <Turnstile key={widgetRun} siteKey={SITE_KEY} onToken={setToken} />
      </div>
      <p>{legal}</p>
      <button type="submit" className="button-primary" disabled={!token || busy}>
        {busy ? fr.signUp.submitting : fr.signUp.submit}
      </button>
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
