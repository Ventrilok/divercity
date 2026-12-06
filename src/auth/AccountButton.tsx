import { useState } from "react";
import { fr } from "../i18n/fr";
import { AccountDialog } from "./AccountDialog";
import "./auth.css";
import { AccountOpener } from "./AccountOpener";
import { NewPasswordDialog } from "./NewPasswordDialog";
import { SignInDialog } from "./SignInDialog";
import { useAccount } from "./useAccount";

type AccountButtonProps = { linkExpired: boolean; passwordRecovery: boolean };

// The sign-in window opens at once when the page was reached through an expired link; the new-password window
// opens once the reset link has signed the diver in.
export function AccountButton({ linkExpired, passwordRecovery }: AccountButtonProps) {
  const { account, displayName, setDisplayName } = useAccount();
  const [dialogOpen, setDialogOpen] = useState(linkExpired);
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
      {account !== undefined && (
        <AccountOpener
          signedIn={account !== null}
          displayName={displayName}
          onOpen={() => setDialogOpen(true)}
        />
      )}
      <SignInDialog
        open={dialogOpen && !account}
        onClose={close}
        message={linkExpired ? fr.auth.linkExpired : null}
      />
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
