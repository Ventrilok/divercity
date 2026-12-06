import type { Pin, PinType } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { MyDeletions, type MyDeletionsProps } from "./MyDeletions";
import { PinExport } from "./PinExport";
import { PinFilters } from "./PinFilters";
import { PinList } from "./PinList";

export type PinsListViewProps = {
  siteId: string;
  allPins: readonly Pin[];
  visiblePins: readonly Pin[];
  types: ReadonlySet<PinType>;
  onTypesChange: (types: ReadonlySet<PinType>) => void;
  lastPinId: string | null;
  onSelect: (pin: Pin) => void;
  onLastPinFocused: () => void;
  myDeletions: MyDeletionsProps;
};

/** The list of the site's pins with its filters, its export and, for a diver, "Mes suppressions". */
export function PinsListView({
  siteId,
  allPins,
  visiblePins,
  types,
  onTypesChange,
  lastPinId,
  onSelect,
  onLastPinFocused,
  myDeletions,
}: PinsListViewProps) {
  return (
    <>
      <PinFilters types={types} allPins={allPins} onChange={onTypesChange} />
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
