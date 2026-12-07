import { fr } from "../i18n/fr";
import { PanelNotice } from "./PanelNotice";
import type { Notice } from "./panel-state";
import { PinsPanelBody, type PinsPanelBodyProps } from "./PinsPanelBody";
import { ShareAnnouncement } from "./ShareStatus";
import "./pins.css";

export type PinsPanelProps = PinsPanelBodyProps & {
  open: boolean;
  userId: string | null | undefined;
  notice: Notice | null;
  onToggle: () => void;
};

export function PinsPanel({ open, userId, notice, onToggle, ...body }: PinsPanelProps) {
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
      {/* Outside the content, which a folded panel hides from screen readers too. */}
      <ShareAnnouncement status={body.sheetShare.status} />
      <div id="pins-content" className="pins-content">
        <h2>{fr.pins.toggle(body.visiblePins.length)}</h2>
        {/* Nothing while the session is unknown: a signed-in diver must not see this text flash by. */}
        {userId === null && !body.form && <p>{fr.pins.signInToEdit}</p>}
        <PanelNotice notice={notice} />
        <PinsPanelBody {...body} />
      </div>
    </aside>
  );
}
