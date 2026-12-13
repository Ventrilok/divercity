import type { NewAccount } from "../data/session";
import { fr } from "../i18n/fr";
import { SignUpPasswords } from "./SignUpPasswords";

type SignUpFieldsProps = {
  values: NewAccount;
  onChange: (values: NewAccount) => void;
  nameProblem: string | null;
  passwordAgain: string;
  onPasswordAgain: (passwordAgain: string) => void;
  passwordProblem: string | null;
};

export function SignUpFields(props: SignUpFieldsProps) {
  const { values, onChange, nameProblem, passwordAgain, onPasswordAgain, passwordProblem } = props;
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
      <SignUpPasswords
        password={values.password}
        onPassword={(password) => onChange({ ...values, password })}
        passwordAgain={passwordAgain}
        onPasswordAgain={onPasswordAgain}
        problem={passwordProblem}
      />
    </>
  );
}
