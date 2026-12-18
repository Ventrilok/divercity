import { PASSWORD_MIN_LENGTH } from "../lib/password-check";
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
};

function describedBy({ id, check, invalid }: PasswordFieldProps) {
  const ids = [check && `${id}-check`, invalid && "password-message"];
  return ids.filter(Boolean).join(" ") || undefined;
}

export function PasswordField(props: PasswordFieldProps) {
  const { id, label, value, onChange, invalid, autoComplete = "new-password", check } = props;
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="password"
        required
        minLength={autoComplete === "new-password" ? PASSWORD_MIN_LENGTH : undefined}
        autoComplete={autoComplete}
        aria-describedby={describedBy(props)}
        aria-invalid={invalid || check?.state === "unmet"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        {...check?.field}
      />
      {check && <FieldCheck id={`${id}-check`} check={check} />}
    </>
  );
}
