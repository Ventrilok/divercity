import type { ReactNode } from "react";
import { fr } from "../i18n/fr";

type SignUpMessageProps = {
  /** What the last send said, or null when it was the pseudonym's or a password's (shown under its field). */
  problem: string | null;
  exists: boolean;
  signInLink: ReactNode;
  forgotLink: ReactNode;
};

export function SignUpMessage({ problem, exists, signInLink, forgotLink }: SignUpMessageProps) {
  if (exists)
    return (
      <p id="sign-up-message" role="alert">
        {fr.signUp.exists} {signInLink} · {forgotLink}
      </p>
    );
  return (
    problem && (
      <p id="sign-up-message" role="alert">
        {problem}
      </p>
    )
  );
}
