import { fr } from "../i18n/fr";

/** "Delete" waits behind this button. */
export function MoreButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="pin-more button-secondary"
      aria-label={fr.pins.more}
      aria-expanded={open}
      onClick={onToggle}
    >
      …
    </button>
  );
}
