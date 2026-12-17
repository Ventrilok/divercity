import type { ReactNode } from "react";
import { ProfileRow } from "../ui/ProfileRow";

type PasswordFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
  /** A new password, the default, follows the sign-up rule: 8 characters at least. */
  autoComplete?: "current-password" | "new-password";
  hint?: string;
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
    hint,
    children,
  } = props;
  const describedBy = [hint && `${id}-hint`, invalid && "password-message"].filter(Boolean);
  return (
    <ProfileRow label={label} htmlFor={id}>
      <input
        id={id}
        type="password"
        required
        minLength={autoComplete === "new-password" ? 8 : undefined}
        autoComplete={autoComplete}
        aria-describedby={describedBy.join(" ") || undefined}
        aria-invalid={invalid}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint && <p id={`${id}-hint`}>{hint}</p>}
      {children}
    </ProfileRow>
  );
}
