import { useState, type FormEvent } from "react";
import { changePassword } from "../data/session";
import { text } from "../i18n/text";
import { PasswordField } from "./PasswordField";
import { usePasswordChecks } from "./usePasswordChecks";

type Status = "idle" | "saving" | "saved" | "wrong" | "mismatch" | "short" | "same" | "failed";

// Two different passwords are said under the second field, by its check.
const messages = (): Partial<Record<Status, string>> => ({
  saved: text.account.passwordSaved,
  wrong: text.account.wrongPassword,
  short: text.signUp.weakPassword,
  same: text.newPassword.same,
  failed: text.account.failed,
});

const EMPTY = { current: "", next: "", again: "" };

function statusOf(result: Awaited<ReturnType<typeof changePassword>>): Status {
  if (result === "saved") return "saved";
  if (result === "wrong-password") return "wrong";
  if (result === "weak-password") return "short";
  return result === "same-password" ? "same" : "failed";
}

function PasswordMessage({ status }: { status: Status }) {
  const message = messages()[status];
  if (!message) return null;
  return (
    <p id="password-message" role={status === "saved" ? "status" : "alert"}>
      {message}
    </p>
  );
}

export function PasswordForm() {
  const [values, setValues] = useState(EMPTY);
  const [status, setStatus] = useState<Status>("idle");
  const checks = usePasswordChecks(values.next, values.again, status === "mismatch");
  const typed = (key: keyof typeof EMPTY) => ({
    value: values[key],
    onChange: (value: string) => setValues({ ...values, [key]: value }),
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    // Two different new passwords never reach the server.
    if (values.next !== values.again) return setStatus("mismatch");
    setStatus("saving");
    const next = statusOf(await changePassword(values.current, values.next));
    if (next === "saved") setValues(EMPTY);
    setStatus(next);
  }

  return (
    <form className="password-form" onSubmit={(event) => void submit(event)}>
      <PasswordField
        id="current-password"
        label={text.account.currentPassword}
        invalid={status === "wrong"}
        autoComplete="current-password"
        {...typed("current")}
      />
      <PasswordField
        id="new-password"
        label={text.account.newPassword}
        invalid={status === "short" || status === "same"}
        check={checks.length}
        {...typed("next")}
      />
      <PasswordField
        id="new-password-again"
        label={text.account.newPasswordAgain}
        check={checks.match}
        {...typed("again")}
      >
        <PasswordMessage status={status} />
        <button type="submit" className="button-primary" disabled={status === "saving"}>
          {text.account.changePassword}
        </button>
      </PasswordField>
    </form>
  );
}
