import { fr } from "../i18n/fr";

/** The short word fits a phone; the long one comes from 600 px. */
export function ShareButton({ onShare }: { onShare: () => void }) {
  return (
    <button type="button" className="pin-share button-secondary" onClick={onShare}>
      <span className="pin-share-short">{fr.share.short}</span>
      <span className="pin-share-full">{fr.share.button}</span>
    </button>
  );
}
