import { useEffect, useRef } from "react";
import { DeleteAccount } from "./DeleteAccount";
import { AccountForm, type AccountFormProps } from "./AccountForm";

type AccountDialogProps = AccountFormProps & { open: boolean };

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
      {open && (
        <>
          <AccountForm onClose={onClose} {...form} />
          <DeleteAccount />
        </>
      )}
    </dialog>
  );
}
