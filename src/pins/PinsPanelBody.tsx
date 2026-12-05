import type { Pin, PinType } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { PinFilters } from "./PinFilters";
import { PinExport } from "./PinExport";
import { PinList } from "./PinList";
import { PinEditor } from "./PinEditor";
import { PinSheet } from "./PinSheet";
import type { Editor, Notice } from "./panel-state";
import type { PinsLoad } from "./usePins";

export type PinsPanelBodyProps = {
  siteId: string;
  load: PinsLoad;
  visiblePins: readonly Pin[];
  types: ReadonlySet<PinType>;
  onTypesChange: (types: ReadonlySet<PinType>) => void;
  sheetPin: Pin | null;
  editor: Editor | null;
  notice: Notice | null;
  lastPinId: string | null;
  onSelect: (pin: Pin) => void;
  onLastPinFocused: () => void;
  onBack: () => void;
  onCancelEditor: () => void;
  onRetry: () => void;
};

export function PinsPanelBody({
  siteId,
  load,
  visiblePins,
  types,
  onTypesChange,
  sheetPin,
  editor,
  notice,
  lastPinId,
  onSelect,
  onLastPinFocused,
  onBack,
  onCancelEditor,
  onRetry,
}: PinsPanelBodyProps) {
  if (editor) return <PinEditor editor={editor} notice={notice} onCancel={onCancelEditor} />;
  if (sheetPin) return <PinSheet pin={sheetPin} onBack={onBack} />;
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
  return (
    <>
      <PinFilters types={types} onChange={onTypesChange} />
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
      <PinExport pins={visiblePins} siteId={siteId} />
    </>
  );
}
