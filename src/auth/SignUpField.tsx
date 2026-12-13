import { useEffect, useRef, type InputHTMLAttributes, type ReactNode } from "react";

type SignUpFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  hint?: string;
  /** Why the last send was refused because of this field; its message sits right under it. */
  problem: ReactNode;
};

export function SignUpField({ id, label, hint, problem, ...input }: SignUpFieldProps) {
  const field = useRef<HTMLInputElement>(null);
  const refused = Boolean(problem);
  // The refused field takes focus: the page scrolls to its message and a screen reader reads it.
  useEffect(() => {
    if (refused) field.current?.focus();
  }, [refused]);
  const described = [hint && `${id}-hint`, refused && `${id}-message`].filter(Boolean).join(" ");
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        ref={field}
        required
        aria-describedby={described || undefined}
        aria-invalid={refused}
        {...input}
      />
      {hint && <p id={`${id}-hint`}>{hint}</p>}
      {refused && (
        <p id={`${id}-message`} role="alert">
          {problem}
        </p>
      )}
    </>
  );
}
