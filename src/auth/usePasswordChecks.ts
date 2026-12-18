import { useState } from "react";
import { text } from "../i18n/text";
import { lengthCheck, matchCheck, type CheckState } from "../lib/password-check";

export type FieldCheckProps = {
  state: CheckState;
  message: string;
  /** For the checked field: a mistake only shows once the diver has left it. */
  field: { onFocus: () => void; onBlur: () => void };
};

const matchMessages = (): Record<CheckState, string> => ({
  pending: "",
  met: text.signUp.passwordsMatch,
  unmet: text.signUp.passwordMismatch,
});

function useLeft(value: string) {
  const [left, setLeft] = useState(false);
  const field = {
    // A field emptied since, after a save for instance, starts afresh.
    onFocus: () => {
      if (value === "") setLeft(false);
    },
    onBlur: () => setLeft(true),
  };
  return [left, field] as const;
}

/** Checks a new password and its confirmation as they are typed. */
export function usePasswordChecks(
  password: string,
  again: string,
  /** The form was sent with two different passwords, perhaps without leaving the field. */
  mismatchSent: boolean,
): { length: FieldCheckProps; match: FieldCheckProps } {
  const [passwordLeft, passwordField] = useLeft(password);
  const [againLeft, againField] = useLeft(again);
  const length = lengthCheck(password, passwordLeft);
  const match = matchCheck(password, again, againLeft || mismatchSent);
  return {
    length: {
      state: length,
      message: length === "unmet" ? text.signUp.weakPassword : text.signUp.passwordHint,
      field: passwordField,
    },
    match: { state: match, message: matchMessages()[match], field: againField },
  };
}
