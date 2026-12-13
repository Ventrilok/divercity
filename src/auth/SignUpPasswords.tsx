import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";

type SignUpPasswordsProps = {
  password: string;
  onPassword: (password: string) => void;
  passwordAgain: string;
  onPasswordAgain: (passwordAgain: string) => void;
  problem: string | null;
};

export function SignUpPasswords(props: SignUpPasswordsProps) {
  const { password, onPassword, passwordAgain, onPasswordAgain, problem } = props;
  const again = useRef<HTMLInputElement>(null);
  // The refused field takes focus: the page scrolls to its message and a screen reader reads it.
  useEffect(() => {
    if (problem) again.current?.focus();
  }, [problem]);
  return (
    <>
      <label htmlFor="sign-up-password">{fr.signUp.password}</label>
      <input
        id="sign-up-password"
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        aria-describedby="sign-up-password-hint"
        value={password}
        onChange={(event) => onPassword(event.target.value)}
      />
      <p id="sign-up-password-hint">{fr.signUp.passwordHint}</p>
      <label htmlFor="sign-up-password-again">{fr.signUp.passwordAgain}</label>
      <input
        id="sign-up-password-again"
        ref={again}
        type="password"
        required
        autoComplete="new-password"
        aria-describedby={problem ? "sign-up-password-message" : undefined}
        aria-invalid={problem !== null}
        value={passwordAgain}
        onChange={(event) => onPasswordAgain(event.target.value)}
      />
      {problem && (
        <p id="sign-up-password-message" role="alert">
          {problem}
        </p>
      )}
    </>
  );
}
