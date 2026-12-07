import type { Pin } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { MyDeletions } from "./MyDeletions";
import { PinEditor, type PinEditorProps } from "./PinEditor";
import { PinSheet } from "./PinSheet";
import { PinsListView, type PinsListViewProps } from "./PinsListView";
import type { SheetActionsProps } from "./SheetActions";
import type { PinsLoad } from "./usePins";
import type { PinShare } from "./useShare";

export type PinsPanelBodyProps = Omit<PinsListViewProps, "allPins"> & {
  load: PinsLoad;
  sheetPin: Pin | null;
  /** The form of a pin, when one is open. */
  form: PinEditorProps | null;
  onBack: () => void;
  /** `null` unless a signed-in diver can edit or delete the pin of the sheet. */
  sheetActions: SheetActionsProps | null;
  /** Shares the sheet's pin, and tells how its last share went. */
  sheetShare: PinShare;
  onRetry: () => void;
};

export function PinsPanelBody({
  load,
  sheetPin,
  form,
  onBack,
  sheetActions,
  sheetShare,
  onRetry,
  ...list
}: PinsPanelBodyProps) {
  if (form) return <PinEditor {...form} />;
  if (sheetPin)
    return (
      <PinSheet
        key={sheetPin.id}
        pin={sheetPin}
        pinCount={list.visiblePins.length}
        onBack={onBack}
        actions={sheetActions}
        onShare={() => sheetShare.share(sheetPin)}
        shareStatus={sheetShare.status}
      />
    );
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
  if (load.pins.length === 0) {
    return (
      <>
        <p>{fr.pins.empty}</p>
        <MyDeletions {...list.myDeletions} />
      </>
    );
  }
  return <PinsListView {...list} allPins={load.pins} />;
}
