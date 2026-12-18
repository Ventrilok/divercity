import { useState, type FormEvent } from "react";
import { saveDisplayName } from "../data/profiles";
import { text } from "../i18n/text";

type DisplayNameFormProps = {
  userId: string;
  displayName: string | null;
  onSaved: (displayName: string) => void;
  onCancel: () => void;
};

type Status = "idle" | "saving" | "taken" | "invalid" | "failed";

const messages = () =>
  ({
    taken: text.account.taken,
    invalid: text.account.invalid,
    failed: text.account.failed,
  }) as const;

// Opened before the pseudonym is read, the field takes it when it comes, unless the diver has started typing.
function useNameField(displayName: string | null) {
  const [name, setName] = useState(displayName ?? "");
  const [shownName, setShownName] = useState(displayName);
  if (shownName !== displayName) {
    setShownName(displayName);
    if (name === (shownName ?? "")) setName(displayName ?? "");
  }
  return [name, setName] as const;
}

export function DisplayNameForm({ userId, displayName, onSaved, onCancel }: DisplayNameFormProps) {
  const [name, setName] = useNameField(displayName);
  const [status, setStatus] = useState<Status>("idle");
  // A taken or invalid pseudonym is the field's error; a failed save is not.
  const fieldError = status === "taken" || status === "invalid";

  async function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    setStatus("saving");
    const result = await saveDisplayName(userId, trimmed);
    // Saved, the row closes on the new pseudonym and this form is gone.
    if (result === "saved") return onSaved(trimmed);
    setName(trimmed);
    setStatus(result);
  }

  return (
    <form onSubmit={(event) => void submit(event)}>
      <label htmlFor="account-display-name">{text.account.editDisplayName}</label>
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
        <p id="account-message" role="alert">
          {messages()[status]}
        </p>
      )}
      <div className="profile-form-actions">
        <button type="button" className="button-secondary" onClick={onCancel}>
          {text.editor.cancel}
        </button>
        <button type="submit" className="button-primary" disabled={status === "saving"}>
          {text.account.save}
        </button>
      </div>
    </form>
  );
}
