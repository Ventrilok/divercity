import { useState, type FormEvent } from "react";
import { text } from "../i18n/text";
import { StepTitle } from "./StepTitle";
import { CodeResend } from "./CodeResend";
import { useEmailCode, type EmailCodeStatus } from "./useEmailCode";

const problems = (): Partial<Record<EmailCodeStatus, string>> => ({
  "wrong-code": text.code.wrong,
  limited: text.auth.limited,
  failed: text.code.failed,
});

type CodeFormProps = {
  /** The address the code was sent to. */
  email: string;
  /** Called just before the code is checked: a right one signs the diver in. */
  onVerify: () => void;
  /** The way back to the previous form, and its text. */
  backText: string;
  onBack: () => void;
};

export function CodeForm({ email, onVerify, backText, onBack }: CodeFormProps) {
  const [code, setCode] = useState("");
  const { status, verify, resend } = useEmailCode(email);
  const problem = problems()[status] ?? null;

  function check(event: FormEvent) {
    event.preventDefault();
    onVerify();
    void verify(code);
  }

  return (
    <form onSubmit={check}>
      <StepTitle>{text.code.title}</StepTitle>
      <p>{text.code.sent(email)}</p>
      <label htmlFor="email-code">{text.code.label}</label>
      <input
        id="email-code"
        required
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-invalid={status === "wrong-code"}
        aria-describedby={problem ? "email-code-message" : undefined}
        value={code}
        onChange={(event) => setCode(event.target.value)}
      />
      <button type="submit" className="button-primary" disabled={status === "checking"}>
        {status === "checking" ? text.code.checking : text.code.submit}
      </button>
      {problem && (
        <p id="email-code-message" role="alert">
          {problem}
        </p>
      )}
      {status === "resent" && <p role="status">{text.code.resent(email)}</p>}
      <CodeResend busy={status === "sending"} onResend={resend} />
      <button type="button" className="auth-switch" onClick={onBack}>
        {backText}
      </button>
    </form>
  );
}
