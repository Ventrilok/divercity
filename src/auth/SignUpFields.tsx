import type { NewAccount } from "../data/session";
import { fr } from "../i18n/fr";

type SignUpFieldsProps = {
  values: NewAccount;
  onChange: (values: NewAccount) => void;
  nameProblem: string | null;
};

export function SignUpFields({ values, onChange, nameProblem }: SignUpFieldsProps) {
  return (
    <>
      <label htmlFor="sign-up-display-name">{fr.signUp.displayName}</label>
      <input
        id="sign-up-display-name"
        required
        autoComplete="nickname"
        aria-describedby={nameProblem ? "sign-up-name-hint sign-up-message" : "sign-up-name-hint"}
        aria-invalid={nameProblem !== null}
        value={values.displayName}
        onChange={(event) => onChange({ ...values, displayName: event.target.value })}
      />
      <p id="sign-up-name-hint">{fr.signUp.displayNameHint}</p>
      {nameProblem && (
        <p id="sign-up-message" role="alert">
          {nameProblem}
        </p>
      )}
      <label htmlFor="sign-up-email">{fr.signUp.email}</label>
      <input
        id="sign-up-email"
        type="email"
        required
        autoComplete="email"
        aria-describedby="sign-up-email-hint"
        value={values.email}
        onChange={(event) => onChange({ ...values, email: event.target.value })}
      />
      <p id="sign-up-email-hint">{fr.signUp.emailHint}</p>
      <label htmlFor="sign-up-password">{fr.signUp.password}</label>
      <input
        id="sign-up-password"
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        aria-describedby="sign-up-password-hint"
        value={values.password}
        onChange={(event) => onChange({ ...values, password: event.target.value })}
      />
      <p id="sign-up-password-hint">{fr.signUp.passwordHint}</p>
    </>
  );
}
