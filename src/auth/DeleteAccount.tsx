import { useEffect, useRef, useState } from "react";
import { deleteMyAccount } from "../data/session";
import { text } from "../i18n/text";
import { DeleteConfirmation } from "./DeleteConfirmation";

type Status = "idle" | "confirming" | "deleting" | "failed";

export function DeleteAccount() {
  const [status, setStatus] = useState<Status>("idle");
  const keep = useRef<HTMLButtonElement>(null);
  const link = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);
  const confirming = status !== "idle";

  // The safe answer takes the focus, so a stray Enter keeps the account; keeping it gives the focus back to the link.
  useEffect(() => {
    if (confirming) keep.current?.focus();
    else if (wasConfirming.current) link.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  async function remove() {
    setStatus("deleting");
    // Once deleted, the account disappears and this whole window with it.
    if ((await deleteMyAccount()) === "failed") setStatus("failed");
  }

  if (confirming) {
    return (
      <DeleteConfirmation
        deleting={status === "deleting"}
        failed={status === "failed"}
        keepRef={keep}
        onDelete={() => void remove()}
        onKeep={() => setStatus("idle")}
      />
    );
  }
  return (
    <div className="delete-account">
      <button
        ref={link}
        type="button"
        className="auth-switch delete-link"
        onClick={() => setStatus("confirming")}
      >
        {text.account.deleteAccount}
      </button>
    </div>
  );
}
