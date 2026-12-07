import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { PinList } from "./PinList";

export type PinsListViewProps = {
  visiblePins: readonly Pin[];
  lastPinId: string | null;
  onSelect: (pin: Pin) => void;
  onLastPinFocused: () => void;
};

/** The list of the site's pins the type filter shows. Their export and "Mes suppressions" are on the pins page. */
export function PinsListView({
  visiblePins,
  lastPinId,
  onSelect,
  onLastPinFocused,
}: PinsListViewProps) {
  return (
    <>
      {visiblePins.length === 0 ? (
        <p>{fr.pins.noMatch}</p>
      ) : (
        <PinList
          pins={visiblePins}
          lastPinId={lastPinId}
          onSelect={onSelect}
          onLastPinFocused={onLastPinFocused}
        />
      )}
      {visiblePins.some((pin) => pin.depthSource === "model" && pin.depthM !== null) && (
        <p className="pin-legend">
          <span className="number">{fr.pins.approxSign}</span> {fr.pins.approxLegend}
        </p>
      )}
    </>
  );
}
