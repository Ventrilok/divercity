import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { MyDeletions, type MyDeletionsProps } from "./MyDeletions";
import { PinExport } from "./PinExport";
import { PinList } from "./PinList";

export type PinsListViewProps = {
  siteId: string;
  visiblePins: readonly Pin[];
  lastPinId: string | null;
  onSelect: (pin: Pin) => void;
  onLastPinFocused: () => void;
  myDeletions: MyDeletionsProps;
};

/** The list of the site's pins the type filter shows, its export and, for a diver, "Mes suppressions". */
export function PinsListView({
  siteId,
  visiblePins,
  lastPinId,
  onSelect,
  onLastPinFocused,
  myDeletions,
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
      <PinExport pins={visiblePins} siteId={siteId} />
      <MyDeletions {...myDeletions} />
    </>
  );
}
