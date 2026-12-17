import { useState, type FormEvent, type ReactNode } from "react";
import { text } from "../i18n/text";
import { StepTitle } from "./StepTitle";
import { CodeForm } from "./CodeForm";
import { SignUpFields } from "./SignUpFields";
import { Turnstile } from "./Turnstile";
import { useSignUp, type SignUpStatus, type SignUpValues } from "./useSignUp";

const SITE_KEY = import.meta.env["VITE_TURNSTILE_SITE_KEY"] ?? "";

const problems = (): Partial<Record<SignUpStatus, string>> => ({
  taken: text.account.taken,
  invalid: text.account.invalid,
  "name-refused": text.signUp.nameRefused,
  mismatch: text.signUp.passwordMismatch,
  "weak-password": text.signUp.weakPassword,
  limited: text.auth.limited,
  failed: text.signUp.failed,
});

const EMPTY: SignUpValues = { displayName: "", email: "", password: "", passwordAgain: "" };

// The field each refusal is about: its message sits under it. Others sit under the button.
const FIELD_OF: Partial<Record<SignUpStatus, keyof SignUpValues>> = {
  taken: "displayName",
  invalid: "displayName",
  "name-refused": "displayName",
  exists: "email",
  "weak-password": "password",
  mismatch: "passwordAgain",
};

// The refusal on one line, the ways out on the next.
function existsMessage(signInLink: ReactNode, forgotLink: ReactNode) {
  return (
    <>
      {text.signUp.exists}
      <br />
      {signInLink} · {forgotLink}
    </>
  );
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
  const refusedField = FIELD_OF[status] ?? null;
  const problem =
    status === "exists" ? existsMessage(signInLink, forgotLink) : (problems()[status] ?? null);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    await submit(values, token);
    setToken(null);
    setWidgetRun((run) => run + 1);
  }

  if (status === "sent")
    return (
      <CodeForm
        email={sentTo}
        onVerify={onVerify}
        backText={text.signUp.changeEmail}
        onBack={edit}
      />
    );

  return (
    <form onSubmit={(event) => void send(event)}>
      <StepTitle>{text.signUp.title}</StepTitle>
      <SignUpFields
        values={values}
        onChange={setValues}
        refusedField={refusedField}
        problem={problem}
      />
      <div role="group" aria-label={text.auth.captcha}>
        <Turnstile key={widgetRun} siteKey={SITE_KEY} onToken={setToken} />
      </div>
      <p>{legal}</p>
      <button type="submit" className="button-primary" disabled={!token || busy}>
        {busy ? text.signUp.submitting : text.signUp.submit}
      </button>
      {!refusedField && problem && <p role="alert">{problem}</p>}
      <p>
        {text.signUp.haveAccount} {signInLink}
      </p>
    </form>
  );
}
