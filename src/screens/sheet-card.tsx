import type { MapCard } from "../map/AnchoredCard";
import { focusMarker } from "../map/focus-marker";
import { PinSheet, type PinSheetProps } from "../pins/PinSheet";

/** The chosen pin's sheet as a card held at the pin; closed by its cross, it gives the keyboard to the pin. */
export function sheetCard(sheet: PinSheetProps | null): MapCard | null {
  if (!sheet) return null;
  const { pin } = sheet;
  const close = () => {
    sheet.onClose();
    focusMarker(pin.id);
  };
  return {
    id: pin.id,
    point: pin.point,
    marker: "pin",
    content: <PinSheet {...sheet} onClose={close} />,
  };
}
