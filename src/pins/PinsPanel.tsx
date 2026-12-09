import { fr } from "../i18n/fr";
import { PinsPanelBody, type PinsPanelBodyProps } from "./PinsPanelBody";
import "./pins.css";

export type PinsPanelProps = PinsPanelBodyProps & {
  open: boolean;
  onToggle: () => void;
};

export function PinsPanel({ open, onToggle, ...body }: PinsPanelProps) {
  return (
    <aside className="pins-panel" aria-label={fr.pins.title} data-open={open}>
      <button
        type="button"
        className="pins-toggle"
        aria-expanded={open}
        aria-controls="pins-content"
        onClick={onToggle}
      >
        {fr.pins.toggle(body.visiblePins.length)}
      </button>
      <div id="pins-content" className="pins-content">
        <h2>{fr.pins.toggle(body.visiblePins.length)}</h2>
        <PinsPanelBody {...body} />
      </div>
    </aside>
  );
}
