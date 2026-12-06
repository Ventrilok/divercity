import { useEffect, useRef } from "react";
import { NewPasswordForm } from "./NewPasswordForm";

export function NewPasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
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
      aria-labelledby="new-password-title"
      onClose={onClose}
    >
      {open && <NewPasswordForm onClose={onClose} />}
    </dialog>
  );
}
