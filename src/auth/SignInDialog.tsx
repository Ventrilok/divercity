import { useEffect, useRef, useState } from "react";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { SignInForm } from "./SignInForm";
import { SignUpForm } from "./SignUpForm";

export type AuthScreen = "sign-in" | "sign-up" | "forgot";

type SignInDialogProps = { open: boolean; onClose: () => void; message: string | null };

export function SignInDialog({ open, onClose, message }: SignInDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [screen, setScreen] = useState<AuthScreen>("sign-in");
  const switched = useRef(false);

  function show(next: AuthScreen) {
    switched.current = true;
    setScreen(next);
  }

  // A new screen replaces the one that had focus: its title takes over, so keyboard and screen-reader users stay put.
  useEffect(() => {
    if (!switched.current) return;
    switched.current = false;
    const title = dialog.current?.querySelector<HTMLElement>("#auth-title");
    if (!title) return;
    title.tabIndex = -1;
    title.focus();
  }, [screen]);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    // Closed on any screen, it reopens on « Connexion ».
    if (!open) setScreen("sign-in");
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog ref={dialog} className="sign-in-dialog" aria-labelledby="auth-title" onClose={onClose}>
      {open && screen === "sign-in" && (
        <SignInForm
          onClose={onClose}
          message={message}
          onSignUp={() => show("sign-up")}
          onForgot={() => show("forgot")}
        />
      )}
      {open && screen === "forgot" && (
        <ForgotPasswordForm onClose={onClose} onSignIn={() => show("sign-in")} />
      )}
      {open && screen === "sign-up" && (
        <SignUpForm onClose={onClose} onSignIn={() => show("sign-in")} />
      )}
    </dialog>
  );
}
