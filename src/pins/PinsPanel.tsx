import type { ReactNode } from "react";
import { fr } from "../i18n/fr";
import "./pins.css";

type Props = {
  count: number;
  open: boolean;
  onToggle: () => void;
  children?: ReactNode;
};

export function PinsPanel({ count, open, onToggle, children }: Props) {
  return (
    <aside className="pins-panel" aria-label={fr.pins.title} data-open={open}>
      <button
        type="button"
        className="pins-toggle"
        aria-expanded={open}
        aria-controls="pins-content"
        onClick={onToggle}
      >
        {fr.pins.toggle(count)}
      </button>
      <div id="pins-content" className="pins-content">
        <h2>{fr.pins.title}</h2>
        {children}
      </div>
    </aside>
  );
}
