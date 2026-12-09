import { useState, type ReactNode } from "react";
import "./auth.css";
import { NewPasswordDialog } from "./NewPasswordDialog";

type AccountButtonProps = {
  /** `undefined` until the stored session has been read. */
  signedIn: boolean | undefined;
  passwordRecovery: boolean;
  /** The header's links, to the sign-in page or the profile: the shell makes them, as it knows the addresses. */
  signInLink: ReactNode;
  profileLink: ReactNode;
};

// The new-password window opens once the reset link has signed the diver in.
export function AccountButton({
  signedIn,
  passwordRecovery,
  signInLink,
  profileLink,
}: AccountButtonProps) {
  const [recoveryOpen, setRecoveryOpen] = useState(passwordRecovery);
  return (
    <>
      {signedIn === false && signInLink}
      {signedIn && profileLink}
      <NewPasswordDialog open={recoveryOpen && !!signedIn} onClose={() => setRecoveryOpen(false)} />
    </>
  );
}
