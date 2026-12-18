import { useState } from "react";
import { text } from "../i18n/text";
import { PASSWORD_MIN_LENGTH } from "../lib/password-check";
import { Icon } from "../ui/Icon";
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
  const [shown, setShown] = useState(false);
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <div className="password-input">
        <input
          id={id}
          type={shown ? "text" : "password"}
          required
          minLength={autoComplete === "new-password" ? PASSWORD_MIN_LENGTH : undefined}
          autoComplete={autoComplete}
          aria-describedby={describedBy(props)}
          aria-invalid={invalid || check?.state === "unmet"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          {...check?.field}
        />
        <button
          type="button"
          className="password-eye"
          aria-label={text.account.showPassword}
          aria-pressed={shown}
          // Looking at the password is not leaving its field.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setShown(!shown)}
        >
          <Icon name={shown ? "eyeOff" : "eye"} />
        </button>
      </div>
      {check && <FieldCheck id={`${id}-check`} check={check} />}
    </>
  );
}
