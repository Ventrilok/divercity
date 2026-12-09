import type { ReactNode } from "react";
import { focusMarker } from "../map/focus-marker";
import type { PinSheetProps } from "../pins/PinSheet";
import { PinSummary } from "../pins/PinSummary";
import type { PinsPanelProps } from "../pins/PinsPanel";

type SheetPlace = { panelSheet: PinSheetProps | null; footCard: ReactNode };

/**
 * Where the chosen pin's sheet shows: in the panel when it is unfolded, else as a short card at the foot of the map,
 * whose « Voir la fiche » unfolds the panel. Closed by its cross, the short card gives the keyboard to the pin.
 */
export function sheetPlace(panel: PinsPanelProps, folds: boolean): SheetPlace {
  const { sheet } = panel;
  if (!sheet || !folds || panel.open) return { panelSheet: sheet, footCard: null };
  const summary = (
    <PinSummary
      pin={sheet.pin}
      onOpen={panel.onToggle}
      onEdit={sheet.actions?.onEdit ?? null}
      onShare={sheet.onShare}
      shareStatus={sheet.shareStatus}
      onClose={() => {
        sheet.onClose();
        focusMarker(sheet.pin.id);
      }}
    />
  );
  return { panelSheet: null, footCard: summary };
}
