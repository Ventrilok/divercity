import { fr } from "../i18n/fr";

export function ShareButton({ onShare }: { onShare: () => void }) {
  return (
    <button type="button" className="pin-share" onClick={onShare}>
      {fr.share.button}
    </button>
  );
}
