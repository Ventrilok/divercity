import { useState, type Dispatch, type SetStateAction } from "react";
import { openLinkedPin } from "./linked-pin";
import type { PanelState } from "./panel-state";
import type { PinsLoad } from "./usePins";

/** Opens the pin a link names once the pins are loaded, and returns the id still waiting. A failed load keeps the request for the next good one. */
export function useLinkedPin(
  requestedPinId: string | null,
  load: PinsLoad,
  setState: Dispatch<SetStateAction<PanelState>>,
): string | null {
  const [waiting, setWaiting] = useState(requestedPinId);
  if (waiting !== null && load.status === "loaded") {
    setWaiting(null);
    setState((state) => openLinkedPin(state, load.pins, waiting));
  }
  return waiting;
}
