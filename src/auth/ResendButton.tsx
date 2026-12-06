import { fr } from "../i18n/fr";

// Enabled once a new captcha widget has given a token.
export function ResendButton({ ready, onResend }: { ready: boolean; onResend: () => void }) {
  return (
    <button type="button" className="button-secondary" disabled={!ready} onClick={onResend}>
      {fr.auth.resend}
    </button>
  );
}
