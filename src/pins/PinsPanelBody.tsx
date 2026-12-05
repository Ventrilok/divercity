import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { PinList } from "./PinList";
import type { PinsLoad } from "./usePins";

export type PinsPanelBodyProps = {
  load: PinsLoad;
  lastPinId: string | null;
  onSelect: (pin: Pin) => void;
  onRetry: () => void;
};

export function PinsPanelBody({ load, lastPinId, onSelect, onRetry }: PinsPanelBodyProps) {
  if (load.status === "loading") return <p>{fr.pins.loading}</p>;
  if (load.status === "failed") {
    return (
      <>
        <p>{fr.pins.loadFailed}</p>
        <button type="button" className="pins-retry" onClick={onRetry}>
          {fr.pins.retry}
        </button>
      </>
    );
  }
  if (load.pins.length === 0) return <p>{fr.pins.empty}</p>;
  return <PinList pins={load.pins} lastPinId={lastPinId} onSelect={onSelect} />;
}
