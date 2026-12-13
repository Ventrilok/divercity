import { useEffect, useRef } from "react";

// Focused as it appears: a screen reader starts reading each new account page or step at its title.
export function StepTitle({ children }: { children: string }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  return (
    <h2 id="auth-title" tabIndex={-1} ref={title}>
      {children}
    </h2>
  );
}
