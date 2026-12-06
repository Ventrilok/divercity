import { useState } from "react";
import type { Pin } from "../data/pin-row";
import { pinLink } from "../lib/map-link";

export type ShareStatus = { kind: "copied" } | { kind: "manual"; url: string } | null;

async function copy(url: string): Promise<ShareStatus> {
  try {
    await navigator.clipboard.writeText(url);
    return { kind: "copied" };
  } catch {
    return { kind: "manual", url };
  }
}

async function shareOrCopy(pin: Pin, url: string): Promise<ShareStatus> {
  if (!("share" in navigator)) return copy(url);
  try {
    await navigator.share({ title: pin.name, url });
    return null;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return null;
    return copy(url);
  }
}

/** Hands the link of a pin to the system share sheet, or copies it. The status belongs to the pin it was made for. */
export function useShare(pin: Pin): { share: () => void; status: ShareStatus } {
  const [made, setMade] = useState<{ pinId: string; status: ShareStatus } | null>(null);
  const share = () => {
    const url = pinLink(window.location.origin, pin.id);
    setMade(null);
    void shareOrCopy(pin, url).then((status) => setMade({ pinId: pin.id, status }));
  };
  return { share, status: made?.pinId === pin.id ? made.status : null };
}
