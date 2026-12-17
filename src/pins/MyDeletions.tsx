import type { Pin } from "../data/pin-row";
import { text } from "../i18n/text";
import "./my-deletions.css";
import "../ui/sheet.css";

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
      <h3>{text.deletion.myDeletions}</h3>
      <ul>
        {pins.map((pin) => (
          <li key={pin.id}>
            <span className="my-deletions-name">{pin.name}</span>
            <button
              type="button"
              className="pin-restore"
              aria-label={text.deletion.restoreNamed(pin.name)}
              disabled={disabled}
              onClick={() => onRestore(pin)}
            >
              {text.deletion.restore}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
