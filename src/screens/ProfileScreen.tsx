import { useEffect, useRef } from "react";
import "../auth/auth-page.css";
import "../auth/profile.css";
import { DeleteAccount } from "../auth/DeleteAccount";
import { DisplayNameForm, type DisplayNameFormProps } from "../auth/DisplayNameForm";
import { PasswordForm } from "../auth/PasswordForm";
import { signOut, type Account } from "../data/session";
import { text } from "../i18n/text";
import { initials } from "../lib/initials";
import { SCREEN_PATHS, signInAddress } from "../lib/routes";
import { replaceScreen } from "../links/useScreen";
import { useScreenTitle } from "./useScreenTitle";

type ProfileScreenProps = Omit<DisplayNameFormProps, "userId"> & {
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
        {account && (
          <div>
            <h2 id="account-title" tabIndex={-1}>
              {text.account.title}
            </h2>
            <div className="profile-identity">
              <span className="profile-initials" aria-hidden="true">
                {initials(form.displayName)}
              </span>
              <p className="profile-name">{form.displayName}</p>
              <p className="profile-email">{account.email}</p>
            </div>
            <DisplayNameForm userId={account.userId} {...form} />
            <PasswordForm />
            <div className="profile-actions">
              <button type="button" className="button-secondary" onClick={() => void signOut()}>
                {text.account.signOut}
              </button>
              <DeleteAccount />
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
