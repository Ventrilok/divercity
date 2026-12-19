import { useState, type ReactNode } from "react";
import "./auth.css";
import { NewPasswordDialog } from "./NewPasswordDialog";

type AccountButtonProps = {
  /** `undefined` until the stored session has been read. */
  signedIn: boolean | undefined;
  passwordRecovery: boolean;
  /** « Se connecter »: the shell makes it, as it knows the address. */
  signInLink: ReactNode;
};

// The new-password window opens once the reset link has signed the diver in.
export function AccountButton({ signedIn, passwordRecovery, signInLink }: AccountButtonProps) {
  const [recoveryOpen, setRecoveryOpen] = useState(passwordRecovery);
  return (
    <>
      {signedIn === false && signInLink}
      <NewPasswordDialog open={recoveryOpen && !!signedIn} onClose={() => setRecoveryOpen(false)} />
    </>
  );
}
