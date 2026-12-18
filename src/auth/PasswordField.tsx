import type { ReactNode } from "react";
import { PASSWORD_MIN_LENGTH } from "../lib/password-check";
import { ProfileRow } from "../ui/ProfileRow";
import { FieldCheck } from "./FieldCheck";
import type { FieldCheckProps } from "./usePasswordChecks";

type PasswordFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  /** A new password, the default, follows the sign-up rule: 8 characters at least. */
  autoComplete?: "current-password" | "new-password";
  check?: FieldCheckProps;
  children?: ReactNode;
};

export function PasswordField(props: PasswordFieldProps) {
  const {
    id,
    label,
    value,
    onChange,
    invalid,
    autoComplete = "new-password",
    check,
    children,
  } = props;
  const describedBy = [check && `${id}-check`, invalid && "password-message"].filter(Boolean);
  return (
    <ProfileRow label={label} htmlFor={id}>
      <input
        id={id}
        type="password"
        required
        minLength={autoComplete === "new-password" ? PASSWORD_MIN_LENGTH : undefined}
        autoComplete={autoComplete}
        aria-describedby={describedBy.join(" ") || undefined}
        aria-invalid={invalid || check?.state === "unmet"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        {...check?.field}
      />
      {check && <FieldCheck id={`${id}-check`} check={check} />}
      {children}
    </ProfileRow>
  );
}
