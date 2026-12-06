import { useState, type FormEvent } from "react";
import { setNewPassword } from "../data/session";
import { fr } from "../i18n/fr";

type Status = "idle" | "saving" | "saved" | "same" | "short" | "failed";

const MESSAGES = {
  saved: fr.newPassword.saved,
  same: fr.newPassword.same,
  short: fr.signUp.weakPassword,
  failed: fr.newPassword.failed,
} as const;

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
      <h2 id="new-password-title">{fr.newPassword.title}</h2>
      <label htmlFor="new-password">{fr.newPassword.password}</label>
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
      <p id="new-password-hint">{fr.newPassword.hint}</p>
      {status !== "idle" && status !== "saving" && (
        <p id="new-password-message" role={status === "saved" ? "status" : "alert"}>
          {MESSAGES[status]}
        </p>
      )}
      <button
        type="submit"
        className="button-primary"
        disabled={status === "saving" || status === "saved"}
      >
        {fr.newPassword.save}
      </button>
      <button type="button" className="button-secondary" onClick={onClose}>
        {fr.newPassword.close}
      </button>
    </form>
  );
}
