import { useEffect, useRef, type InputHTMLAttributes, type ReactNode } from "react";
import { FieldCheck } from "./FieldCheck";
import type { FieldCheckProps } from "./usePasswordChecks";

type SignUpFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  hint?: string;
  check?: FieldCheckProps;
  /** The last send was refused because of this field. */
  refused: boolean;
  /** Why it was refused, right under the field; a check says it by itself. */
  problem: ReactNode;
};

function describedBy({ id, hint, check, problem }: SignUpFieldProps) {
  const ids = [hint && `${id}-hint`, check && `${id}-check`, problem && `${id}-message`];
  return ids.filter(Boolean).join(" ") || undefined;
}

export function SignUpField(props: SignUpFieldProps) {
  const { id, label, hint, check, refused, problem, ...input } = props;
  const field = useRef<HTMLInputElement>(null);
  // The refused field takes focus: the page scrolls to its message and a screen reader reads it.
  useEffect(() => {
    if (refused) field.current?.focus();
  }, [refused]);
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        ref={field}
        required
        aria-describedby={describedBy(props)}
        aria-invalid={Boolean(problem) || check?.state === "unmet"}
        {...input}
        {...check?.field}
      />
      {hint && <p id={`${id}-hint`}>{hint}</p>}
      {check && <FieldCheck id={`${id}-check`} check={check} />}
      {problem && (
        <p id={`${id}-message`} role="alert">
          {problem}
        </p>
      )}
    </>
  );
}
