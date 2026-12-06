import { fr } from "../i18n/fr";

/** On a phone, "Delete" waits behind this button; from 600 px it is hidden. */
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
