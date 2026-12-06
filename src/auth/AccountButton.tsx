import { useState } from "react";
import { fr } from "../i18n/fr";
import { AccountDialog } from "./AccountDialog";
import "./auth.css";
import { initials } from "./initials";
import { SignInDialog } from "./SignInDialog";
import { useAccount } from "./useAccount";

// The sign-in window opens at once when the page was reached through an expired link.
export function AccountButton({ linkExpired }: { linkExpired: boolean }) {
  const { account, displayName, setDisplayName } = useAccount();
  const [dialogOpen, setDialogOpen] = useState(linkExpired);
  const close = () => setDialogOpen(false);
  // Until the pseudonym is read, or if it cannot be, the button still has a name.
  const accountLabel = displayName ?? fr.account.title;

  // Signing in or out never opens a window by itself.
  const userId = account?.userId ?? null;
  const [seenUserId, setSeenUserId] = useState(userId);
  if (seenUserId !== userId) {
    setSeenUserId(userId);
    setDialogOpen(false);
  }

  return (
    <>
      {account === undefined ? null : account ? (
        <button
          type="button"
          className="account-button"
          title={accountLabel}
          aria-label={accountLabel}
          data-initials={initials(accountLabel)}
          onClick={() => setDialogOpen(true)}
        >
          <span className="account-name">{accountLabel}</span>
        </button>
      ) : (
        <button
          type="button"
          className="account-button button-secondary"
          onClick={() => setDialogOpen(true)}
        >
          {fr.auth.signIn}
        </button>
      )}
      <SignInDialog
        open={dialogOpen && !account}
        onClose={close}
        message={linkExpired ? fr.auth.linkExpired : null}
      />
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
