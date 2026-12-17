import { useState, type FormEvent } from "react";
import { setNewPassword } from "../data/session";
import { text } from "../i18n/text";

type Status = "idle" | "saving" | "saved" | "same" | "short" | "failed";

const messages = () =>
  ({
    saved: text.newPassword.saved,
    same: text.newPassword.same,
    short: text.signUp.weakPassword,
    failed: text.newPassword.failed,
  }) as const;

export function NewPasswordForm({ onClose }: { onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const fieldError = status === "same" || status === "short";

  async function submit(event: FormEvent) {
    event.preventDefault();
    setStatus("saving");
    const result = await setNewPassword(password);
    if (result === "saved") setStatus("saved");
    else if (result === "same-password") setStatus("same");
    else setStatus(result === "weak-password" ? "short" : "failed");
  }

  return (
    <form onSubmit={(event) => void submit(event)}>
      <h2 id="new-password-title">{text.newPassword.title}</h2>
      <label htmlFor="new-password">{text.newPassword.password}</label>
      <input
        id="new-password"
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        aria-describedby={
          fieldError ? "new-password-hint new-password-message" : "new-password-hint"
        }
        aria-invalid={fieldError}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <p id="new-password-hint">{text.newPassword.hint}</p>
      {status !== "idle" && status !== "saving" && (
        <p id="new-password-message" role={status === "saved" ? "status" : "alert"}>
          {messages()[status]}
        </p>
      )}
      <button
        type="submit"
        className="button-primary"
        disabled={status === "saving" || status === "saved"}
      >
        {text.newPassword.save}
      </button>
      <button type="button" className="button-secondary" onClick={onClose}>
        {text.newPassword.close}
      </button>
    </form>
  );
}
