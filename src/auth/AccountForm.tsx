import { useState, type FormEvent } from "react";
import { saveDisplayName } from "../data/profiles";
import { signOut, type Account } from "../data/session";
import { fr } from "../i18n/fr";

export type AccountFormProps = {
  onClose: () => void;
  account: Account;
  displayName: string | null;
  onRenamed: (displayName: string) => void;
};

type Status = "idle" | "saving" | "saved" | "taken" | "invalid" | "failed";

const MESSAGES = {
  saved: fr.account.saved,
  taken: fr.account.taken,
  invalid: fr.account.invalid,
  failed: fr.account.failed,
} as const;

export function AccountForm({ onClose, account, displayName, onRenamed }: AccountFormProps) {
  const [name, setName] = useState(displayName ?? "");
  const [status, setStatus] = useState<Status>("idle");
  // A taken or invalid pseudonym is the field's error; a failed save is not.
  const fieldError = status === "taken" || status === "invalid";

  async function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    setStatus("saving");
    const result = await saveDisplayName(account.userId, trimmed);
    if (result === "saved") onRenamed(trimmed);
    setName(trimmed);
    setStatus(result);
  }

  return (
    <form onSubmit={(event) => void submit(event)}>
      <h2 id="account-title">{fr.account.title}</h2>
      <p>
        {fr.account.signedInWith} {account.email}
      </p>
      <label htmlFor="account-display-name">{fr.account.displayName}</label>
      <input
        id="account-display-name"
        required
        autoComplete="nickname"
        aria-describedby={fieldError ? "account-hint account-message" : "account-hint"}
        aria-invalid={fieldError}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <p id="account-hint">{fr.account.hint}</p>
      {status !== "idle" && status !== "saving" && (
        <p id="account-message" role={status === "saved" ? "status" : "alert"}>
          {MESSAGES[status]}
        </p>
      )}
      <button type="submit" className="button-primary" disabled={status === "saving"}>
        {fr.account.save}
      </button>
      <button type="button" className="button-secondary" onClick={() => void signOut()}>
        {fr.account.signOut}
      </button>
      <button type="button" className="button-secondary" onClick={onClose}>
        {fr.account.close}
      </button>
    </form>
  );
}
