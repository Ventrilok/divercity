import type { ReactNode } from "react";
import type { MapCard } from "../map/AnchoredCard";
import { focusMarker } from "../map/focus-marker";
import type { PinSheetProps } from "../pins/PinSheet";
import { PinSummary } from "../pins/PinSummary";
import type { PinsPanelProps } from "../pins/PinsPanel";
import { sheetCard } from "./sheet-card";

type SheetPlace = {
  panelSheet: PinSheetProps | null;
  footCard: ReactNode;
  mapCard: MapCard | null;
};

/**
 * Where the chosen pin's sheet shows. Wider than a phone, as a card held at the pin. On a phone, in the panel when it
 * is unfolded, else as a short card at the foot of the map, whose « Voir la fiche » unfolds the panel. Closed by its
 * cross, the sheet gives the keyboard to the pin.
 */
export function sheetPlace(panel: PinsPanelProps, wide: boolean): SheetPlace {
  const { sheet } = panel;
  if (!sheet) return { panelSheet: null, footCard: null, mapCard: null };
  if (wide) return { panelSheet: null, footCard: null, mapCard: sheetCard(sheet) };
  const onClose = () => {
    sheet.onClose();
    focusMarker(sheet.pin.id);
  };
  if (panel.open) return { panelSheet: { ...sheet, onClose }, footCard: null, mapCard: null };
  const summary = (
    <PinSummary
      pin={sheet.pin}
      onOpen={panel.onToggle}
      onEdit={sheet.actions?.onEdit ?? null}
      onShare={sheet.onShare}
      shareStatus={sheet.shareStatus}
      onClose={onClose}
    />
  );
  return { panelSheet: null, footCard: summary, mapCard: null };
}
