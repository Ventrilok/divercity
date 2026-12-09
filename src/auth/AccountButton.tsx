import { useState, type ReactNode } from "react";
import { AccountDialog } from "./AccountDialog";
import "./auth.css";
import { AccountOpener } from "./AccountOpener";
import { NewPasswordDialog } from "./NewPasswordDialog";
import { useAccount } from "./useAccount";

type AccountButtonProps = {
  passwordRecovery: boolean;
  /** « Se connecter », a link to the sign-in page: the shell makes it, as it knows the addresses. */
  signInLink: ReactNode;
};

// The new-password window opens once the reset link has signed the diver in.
export function AccountButton({ passwordRecovery, signInLink }: AccountButtonProps) {
  const { account, displayName, setDisplayName } = useAccount();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [recoveryOpen, setRecoveryOpen] = useState(passwordRecovery);
  const close = () => setDialogOpen(false);

  // Signing in or out never opens a window by itself.
  const userId = account?.userId ?? null;
  const [seenUserId, setSeenUserId] = useState(userId);
  if (seenUserId !== userId) {
    setSeenUserId(userId);
    setDialogOpen(false);
  }

  return (
    <>
      {account === null && signInLink}
      {account && <AccountOpener displayName={displayName} onOpen={() => setDialogOpen(true)} />}
      <NewPasswordDialog open={recoveryOpen && !!account} onClose={() => setRecoveryOpen(false)} />
      {account && (
        <AccountDialog
          open={dialogOpen}
          onClose={close}
          account={account}
          displayName={displayName}
          onRenamed={setDisplayName}
        />
      )}
    </>
  );
}
