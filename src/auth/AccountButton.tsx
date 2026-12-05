import { useState } from "react";
import { fr } from "../i18n/fr";
import "./auth.css";
import { SignInDialog } from "./SignInDialog";
import { useAccount } from "./useAccount";

export function AccountButton() {
  const { account, displayName } = useAccount();
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <>
      {account ? (
        <p className="account-button" title={displayName ?? ""}>
          {displayName ?? ""}
        </p>
      ) : (
        <button type="button" className="account-button" onClick={() => setDialogOpen(true)}>
          {fr.auth.signIn}
        </button>
      )}
      <SignInDialog open={dialogOpen && !account} onClose={() => setDialogOpen(false)} />
    </>
  );
}
