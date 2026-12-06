import { fr } from "../i18n/fr";

export function SignInLinks({
  onForgot,
  onSignUp,
}: {
  onForgot: () => void;
  onSignUp: () => void;
}) {
  return (
    <>
      <button type="button" className="auth-switch" onClick={onForgot}>
        {fr.auth.forgot}
      </button>
      <p>
        {fr.auth.noAccount}{" "}
        <button type="button" className="auth-switch" onClick={onSignUp}>
          {fr.auth.createAccount}
        </button>
      </p>
    </>
  );
}
