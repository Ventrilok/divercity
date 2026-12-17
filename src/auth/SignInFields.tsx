import { text } from "../i18n/text";

type SignInFieldsProps = {
  email: string;
  password: string;
  onEmail: (email: string) => void;
  onPassword: (password: string) => void;
};

export function SignInFields({ email, password, onEmail, onPassword }: SignInFieldsProps) {
  return (
    <>
      <label htmlFor="sign-in-email">{text.auth.email}</label>
      <input
        id="sign-in-email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(event) => onEmail(event.target.value)}
      />
      <label htmlFor="sign-in-password">{text.auth.password}</label>
      <input
        id="sign-in-password"
        type="password"
        required
        autoComplete="current-password"
        value={password}
        onChange={(event) => onPassword(event.target.value)}
      />
    </>
  );
}
