import { fr } from "../i18n/fr";
import { PanelNotice } from "./PanelNotice";
import type { Notice } from "./panel-state";
import { PinAdd } from "./PinAdd";
import { PinsPanelBody, type PinsPanelBodyProps } from "./PinsPanelBody";
import "./pins.css";

export type PinsPanelProps = PinsPanelBodyProps & {
  open: boolean;
  userId: string | null | undefined;
  addFocus: number;
  notice: Notice | null;
  onToggle: () => void;
  onAdd: () => void;
  onAddFocused: () => void;
};

export function PinsPanel({
  open,
  userId,
  addFocus,
  notice,
  onToggle,
  onAdd,
  onAddFocused,
  ...body
}: PinsPanelProps) {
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
        {/* The form takes the whole panel: an "Add" button there would replace what the diver is typing. */}
        {!body.form && (
          <PinAdd userId={userId} focusKey={addFocus} onAdd={onAdd} onFocused={onAddFocused} />
        )}
        <PanelNotice notice={notice} />
        <PinsPanelBody {...body} />
      </div>
    </aside>
  );
}
