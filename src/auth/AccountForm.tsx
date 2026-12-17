import { useState, type FormEvent } from "react";
import { saveDisplayName } from "../data/profiles";
import { signOut, type Account } from "../data/session";
import { text } from "../i18n/text";

export type AccountFormProps = {
  account: Account;
  displayName: string | null;
  onRenamed: (displayName: string) => void;
};

type Status = "idle" | "saving" | "saved" | "taken" | "invalid" | "failed";

const messages = () =>
  ({
    saved: text.account.saved,
    taken: text.account.taken,
    invalid: text.account.invalid,
    failed: text.account.failed,
  }) as const;

// Opened from its address, the page shows before the pseudonym is read: the field takes it when it comes,
// unless the diver has started typing.
function useNameField(displayName: string | null) {
  const [name, setName] = useState(displayName ?? "");
  const [shownName, setShownName] = useState(displayName);
  if (shownName !== displayName) {
    setShownName(displayName);
    if (name === (shownName ?? "")) setName(displayName ?? "");
  }
  return [name, setName] as const;
}

export function AccountForm({ account, displayName, onRenamed }: AccountFormProps) {
  const [name, setName] = useNameField(displayName);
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
      <h2 id="account-title" tabIndex={-1}>
        {text.account.title}
      </h2>
      <p>
        {text.account.signedInWith} {account.email}
      </p>
      <label htmlFor="account-display-name">{text.account.displayName}</label>
      <input
        id="account-display-name"
        required
        autoComplete="nickname"
        aria-describedby={fieldError ? "account-hint account-message" : "account-hint"}
        aria-invalid={fieldError}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <p id="account-hint">{text.account.hint}</p>
      {status !== "idle" && status !== "saving" && (
        <p id="account-message" role={status === "saved" ? "status" : "alert"}>
          {messages()[status]}
        </p>
      )}
      <button type="submit" className="button-primary" disabled={status === "saving"}>
        {text.account.save}
      </button>
      <button type="button" className="button-secondary" onClick={() => void signOut()}>
        {text.account.signOut}
      </button>
    </form>
  );
}
