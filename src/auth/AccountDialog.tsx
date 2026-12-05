import { useEffect, useRef, useState, type FormEvent } from "react";
import { saveDisplayName } from "../data/profiles";
import { signOut, type Account } from "../data/session";
import { fr } from "../i18n/fr";

type AccountDialogProps = {
  open: boolean;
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

function AccountForm({
  onClose,
  account,
  displayName,
  onRenamed,
}: Omit<AccountDialogProps, "open">) {
  const [name, setName] = useState(displayName ?? "");
  const [status, setStatus] = useState<Status>("idle");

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
        aria-describedby="account-hint"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <p id="account-hint">{fr.account.hint}</p>
      <button type="submit" disabled={status === "saving"}>
        {fr.account.save}
      </button>
      {status !== "idle" && status !== "saving" && (
        <p role={status === "saved" ? "status" : "alert"}>{MESSAGES[status]}</p>
      )}
      <button type="button" onClick={() => void signOut()}>
        {fr.account.signOut}
      </button>
      <button type="button" onClick={onClose}>
        {fr.account.close}
      </button>
    </form>
  );
}

export function AccountDialog({ open, onClose, ...form }: AccountDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className="sign-in-dialog"
      aria-labelledby="account-title"
      onClose={onClose}
    >
      {open && <AccountForm onClose={onClose} {...form} />}
    </dialog>
  );
}
