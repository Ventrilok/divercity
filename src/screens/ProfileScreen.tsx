import { useEffect, useRef } from "react";
import { AccountForm, type AccountFormProps } from "../auth/AccountForm";
import { CoordinateFormatRow } from "../auth/CoordinateFormatRow";
import "../auth/auth-page.css";
import { DeleteAccount } from "../auth/DeleteAccount";
import { PasswordForm } from "../auth/PasswordForm";
import type { Account } from "../data/session";
import { text } from "../i18n/text";
import { SCREEN_PATHS, signInAddress } from "../lib/routes";
import { replaceScreen } from "../links/useScreen";
import { useScreenTitle } from "./useScreenTitle";

type ProfileScreenProps = Omit<AccountFormProps, "account"> & {
  /** `undefined` until the stored session has been read. */
  account: Account | null | undefined;
};

export function ProfileScreen({ account, ...form }: ProfileScreenProps) {
  useScreenTitle(text.screens.titles.profile);
  const wasSignedIn = useRef(false);
  // A visitor signs in first, then comes back; a diver who signs out or deletes the account goes on to the map.
  useEffect(() => {
    if (account) wasSignedIn.current = true;
    if (account === null) {
      replaceScreen(wasSignedIn.current ? SCREEN_PATHS.map : signInAddress(SCREEN_PATHS.profile));
    }
  }, [account]);
  // A screen reader starts reading the new page at its title.
  const ready = !!account;
  useEffect(() => {
    if (ready) document.getElementById("account-title")?.focus();
  }, [ready]);

  return (
    <main className="auth-page profile-page">
      <section className="auth-page-form">
        <div>
          {account && <AccountForm account={account} {...form} />}
          {account && <PasswordForm />}
          {account && <CoordinateFormatRow />}
          {account && <DeleteAccount />}
        </div>
      </section>
    </main>
  );
}
