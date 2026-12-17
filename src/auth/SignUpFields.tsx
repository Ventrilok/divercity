import type { ReactNode } from "react";
import { text } from "../i18n/text";
import { SignUpField } from "./SignUpField";
import type { SignUpValues } from "./useSignUp";

type SignUpFieldsProps = {
  values: SignUpValues;
  onChange: (values: SignUpValues) => void;
  /** The field the last send was refused for, and why. */
  refusedField: keyof SignUpValues | null;
  problem: ReactNode;
};

export function SignUpFields({ values, onChange, refusedField, problem }: SignUpFieldsProps) {
  // The props every field shares: its value, its changes, and the refusal when it is the one refused.
  const bind = (name: keyof SignUpValues) => ({
    value: values[name],
    onChange: (event: { target: { value: string } }) =>
      onChange({ ...values, [name]: event.target.value }),
    problem: refusedField === name ? problem : null,
  });
  return (
    <>
      <SignUpField
        id="sign-up-display-name"
        label={text.signUp.displayName}
        hint={text.signUp.displayNameHint}
        autoComplete="nickname"
        {...bind("displayName")}
      />
      <SignUpField
        id="sign-up-email"
        label={text.signUp.email}
        hint={text.signUp.emailHint}
        type="email"
        autoComplete="email"
        {...bind("email")}
      />
      <SignUpField
        id="sign-up-password"
        label={text.signUp.password}
        hint={text.signUp.passwordHint}
        type="password"
        minLength={8}
        autoComplete="new-password"
        {...bind("password")}
      />
      <SignUpField
        id="sign-up-password-again"
        label={text.signUp.passwordAgain}
        type="password"
        autoComplete="new-password"
        {...bind("passwordAgain")}
      />
    </>
  );
}
