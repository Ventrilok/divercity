import { useState } from "react";
import type { Pin } from "../data/pin-row";
import { pinLink } from "../lib/map-link";
import { shareOrCopy, type ShareStatus } from "../lib/share-or-copy";

/** Hands the link of a pin to the system share sheet, or copies it. The status belongs to the pin it was made for. */
export function useShare(pin: Pin): { share: () => void; status: ShareStatus } {
  const [made, setMade] = useState<{ pinId: string; status: ShareStatus } | null>(null);
  const share = () => {
    const url = pinLink(window.location.origin, pin.id);
    setMade(null);
    void shareOrCopy(pin.name, url).then((status) => setMade({ pinId: pin.id, status }));
  };
  return { share, status: made?.pinId === pin.id ? made.status : null };
}
