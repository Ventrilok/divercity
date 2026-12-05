import { useEffect, useRef } from "react";
import { SignInForm } from "./SignInForm";

type SignInDialogProps = { open: boolean; onClose: () => void; message: string | null };

export function SignInDialog({ open, onClose, message }: SignInDialogProps) {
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
      aria-labelledby="sign-in-title"
      onClose={onClose}
    >
      {open && <SignInForm onClose={onClose} message={message} />}
    </dialog>
  );
}
