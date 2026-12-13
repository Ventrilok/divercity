import { useEffect } from "react";
import { AuthPage } from "../auth/AuthPage";
import { ForgotPasswordForm } from "../auth/ForgotPasswordForm";
import { SignInForm } from "../auth/SignInForm";
import { SignUpForm } from "../auth/SignUpForm";
import { useAccount } from "../auth/useAccount";
import { fr } from "../i18n/fr";
import { returnAddress, SCREEN_PATHS } from "../lib/routes";
import { Link } from "../links/Link";
import { replaceScreen } from "../links/useScreen";
import { useScreenTitle } from "./useScreenTitle";

export type AccountPage = "signIn" | "signUp" | "forgotPassword";

type AuthScreenProps = { page: AccountPage; linkExpired: boolean; pinCount: number | null };

export function AuthScreen({ page, linkExpired, pinCount }: AuthScreenProps) {
  useScreenTitle(fr.screens.titles[page]);
  const { account } = useAccount();
  // Signed in, here or in another tab, the diver goes back to the page they came from; back does not return here.
  useEffect(() => {
    if (account) replaceScreen(returnAddress(window.location.search));
  }, [account]);
  // A screen reader starts reading the new page at its title.
  useEffect(() => document.getElementById("auth-title")?.focus(), [page]);

  // The way back after signing in goes along from one account page to the next.
  const to = (target: AccountPage, text: string) => (
    <Link href={SCREEN_PATHS[target] + window.location.search} className="auth-switch">
      {text}
    </Link>
  );
  // A new tab, so the form keeps what the diver typed.
  const rules = (target: "terms" | "privacy") => (
    <a href={SCREEN_PATHS[target]} target="_blank" rel="noopener">
      {fr.signUp.legal[target]}
    </a>
  );
  return (
    <AuthPage pinCount={pinCount}>
      {page === "signIn" && (
        <SignInForm
          message={linkExpired ? fr.auth.linkExpired : null}
          forgotLink={to("forgotPassword", fr.auth.forgot)}
          signUpLink={to("signUp", fr.auth.createAccount)}
        />
      )}
      {page === "signUp" && (
        <SignUpForm
          signInLink={to("signIn", fr.signUp.signIn)}
          forgotLink={to("forgotPassword", fr.auth.forgot)}
          legal={
            <>
              {fr.signUp.legal.start}
              {rules("terms")}
              {fr.signUp.legal.and}
              {rules("privacy")}.
            </>
          }
        />
      )}
      {page === "forgotPassword" && (
        <ForgotPasswordForm signInLink={to("signIn", fr.forgot.back)} />
      )}
    </AuthPage>
  );
}
