import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import "./my-deletions.css";
import "./pin-sheet.css";

export type MyDeletionsProps = {
  /** The pins the diver deleted, still offline; empty for a visitor. */
  pins: readonly Pin[];
  /** A restore is under way: no other can start. */
  disabled: boolean;
  onRestore: (pin: Pin) => void;
};

export function MyDeletions({ pins, disabled, onRestore }: MyDeletionsProps) {
  if (pins.length === 0) return null;
  return (
    <section className="my-deletions">
      <h3>{fr.deletion.myDeletions}</h3>
      <ul>
        {pins.map((pin) => (
          <li key={pin.id}>
            <span id={`deleted-${pin.id}`} className="my-deletions-name">
              {pin.name}
            </span>
            <button
              type="button"
              className="pin-restore"
              aria-describedby={`deleted-${pin.id}`}
              disabled={disabled}
              onClick={() => onRestore(pin)}
            >
              {fr.deletion.restore}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
