import type { ReactNode } from "react";
import { fr } from "../i18n/fr";

export function SignInLinks({ forgot, signUp }: { forgot: ReactNode; signUp: ReactNode }) {
  return (
    <>
      {forgot}
      <p>
        {fr.auth.noAccount} {signUp}
      </p>
    </>
  );
}
