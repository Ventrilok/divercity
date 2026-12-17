import type { ReactNode } from "react";
import { text } from "../i18n/text";

export function SignInLinks({ forgot, signUp }: { forgot: ReactNode; signUp: ReactNode }) {
  return (
    <>
      {forgot}
      <p>
        {text.auth.noAccount} {signUp}
      </p>
    </>
  );
}
