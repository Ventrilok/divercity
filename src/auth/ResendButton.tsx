type ResendButtonProps = { ready: boolean; onResend: () => void; text: string };

// Enabled once a new captcha widget has given a token.
export function ResendButton({ ready, onResend, text }: ResendButtonProps) {
  return (
    <button type="button" className="button-secondary" disabled={!ready} onClick={onResend}>
      {text}
    </button>
  );
}
