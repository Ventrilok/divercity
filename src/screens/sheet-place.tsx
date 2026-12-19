import type { ReactNode } from "react";
import type { MapCard } from "../map/AnchoredCard";
import { focusMarker } from "../map/focus-marker";
import type { PinSheetProps } from "../pins/PinSheet";
import { PinSummary } from "../pins/PinSummary";
import type { PinsPanelProps } from "../pins/PinsPanel";

type SheetPlace = {
  panelSheet: PinSheetProps | null;
  footCard: ReactNode;
  mapCard: MapCard | null;
};

/**
 * Where the chosen pin shows: a short card, at its marker when the panel sits beside the map, else at the foot of the
 * map; pressed, the card gives way to the whole sheet in the panel. Closed by its cross, either gives the keyboard to
 * the pin.
 */
export function sheetPlace({ sheet, open, onToggle }: PinsPanelProps, wide: boolean): SheetPlace {
  if (!sheet) return { panelSheet: null, footCard: null, mapCard: null };
  const { pin } = sheet;
  const onClose = () => {
    sheet.onClose();
    focusMarker(pin.id);
  };
  if (open) return { panelSheet: { ...sheet, onClose }, footCard: null, mapCard: null };
  const card = (
    <PinSummary
      key={pin.id}
      pin={pin}
      siteName={sheet.siteName}
      onOpen={onToggle}
      onEdit={sheet.actions?.onEdit ?? null}
      shareStatus={sheet.shareStatus}
      onClose={onClose}
    />
  );
  if (!wide) return { panelSheet: null, footCard: card, mapCard: null };
  const mapCard: MapCard = { id: pin.id, point: pin.point, marker: "pin", content: card };
  return { panelSheet: null, footCard: null, mapCard };
}
