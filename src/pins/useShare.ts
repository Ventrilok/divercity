import { useState } from "react";
import type { Pin } from "../data/pin-row";
import { pinLink } from "../lib/map-link";
import { shareOrCopy, type ShareStatus } from "../lib/share-or-copy";

export type PinShare = { share: (pin: Pin) => void; status: ShareStatus };

/**
 * Hands the link of a pin to the system share sheet, or copies it, from its sheet or from its menu. The status
 * belongs to the pin it was made for, shown in its sheet: once the sheet shows another pin or the list, it goes,
 * and a late answer for a pin left meanwhile is dropped.
 */
export function useShare(sheetPin: Pin | null): PinShare {
  const sheetPinId = sheetPin?.id ?? null;
  const [made, setMade] = useState<{ pinId: string; status: ShareStatus } | null>(null);
  if (made && made.pinId !== sheetPinId) setMade(null);
  const share = (pin: Pin) => {
    const url = pinLink(window.location.origin, pin.id);
    setMade(null);
    void shareOrCopy(pin.name, url).then((status) => setMade({ pinId: pin.id, status }));
  };
  return { share, status: made?.pinId === sheetPinId ? made.status : null };
}
