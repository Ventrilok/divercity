import { useEffect, useState } from "react";
import { AuthPage } from "../auth/AuthPage";
import { ForgotPasswordForm } from "../auth/ForgotPasswordForm";
import { SignInForm } from "../auth/SignInForm";
import { SignUpForm } from "../auth/SignUpForm";
import { useAccount } from "../auth/useAccount";
import { Welcome } from "../auth/Welcome";
import { text } from "../i18n/text";
import { returnAddress, SCREEN_PATHS } from "../lib/routes";
import { Link } from "../links/Link";
import { replaceScreen } from "../links/useScreen";
import { useScreenTitle } from "./useScreenTitle";

export type AccountPage = "signIn" | "signUp" | "forgotPassword";

// A new tab, so the form keeps what the diver typed.
const rules = (target: "terms" | "privacy") => (
  <a href={SCREEN_PATHS[target]} target="_blank" rel="noopener">
    {text.signUp.legal[target]}
  </a>
);

const legal = () => (
  <>
    {text.signUp.legal.start}
    {rules("terms")}
    {text.signUp.legal.and}
    {rules("privacy")}.
  </>
);

type AuthScreenProps = { page: AccountPage; linkExpired: boolean; pinCount: number | null };

export function AuthScreen({ page, linkExpired, pinCount }: AuthScreenProps) {
  useScreenTitle(text.screens.titles[page]);
  const { account, displayName } = useAccount();
  // Set as an e-mailed code is checked, on this page: the sign-in it brings shows the welcome instead of leaving.
  const [codeOn, setCodeOn] = useState<AccountPage | null>(null);
  const welcome = codeOn === page && !!account;
  const goBack = () => replaceScreen(returnAddress(window.location.search));
  // Signed in, here or in another tab, the diver goes back to the page they came from; back does not return here.
  useEffect(() => {
    if (account && codeOn !== page) goBack();
  }, [account, codeOn, page]);

  // The way back after signing in goes along from one account page to the next.
  const to = (target: AccountPage, text: string) => (
    <Link href={SCREEN_PATHS[target] + window.location.search} className="auth-switch">
      {text}
    </Link>
  );
  return (
    <AuthPage pinCount={pinCount}>
      {welcome && <Welcome displayName={displayName} onExplore={goBack} />}
      {!welcome && page === "signIn" && (
        <SignInForm
          message={linkExpired ? text.auth.linkExpired : null}
          forgotLink={to("forgotPassword", text.auth.forgot)}
          signUpLink={to("signUp", text.auth.createAccount)}
          onVerify={() => setCodeOn(page)}
        />
      )}
      {!welcome && page === "signUp" && (
        <SignUpForm
          signInLink={to("signIn", text.signUp.signIn)}
          forgotLink={to("forgotPassword", text.auth.forgot)}
          onVerify={() => setCodeOn(page)}
          legal={legal()}
        />
      )}
      {page === "forgotPassword" && (
        <ForgotPasswordForm signInLink={to("signIn", text.forgot.back)} />
      )}
    </AuthPage>
  );
}
