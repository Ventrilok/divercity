import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";

/** The short word fits a phone; the long one comes from 600 px. */
export function ShareButton({ onShare }: { onShare: () => void }) {
  return (
    <button type="button" className="pin-share button-secondary" onClick={onShare}>
      <Icon name="link" />
      <span className="pin-share-short">{text.share.short}</span>
      <span className="pin-share-full">{text.share.button}</span>
    </button>
  );
}
