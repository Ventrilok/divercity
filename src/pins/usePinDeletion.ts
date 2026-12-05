import { useState, type Dispatch, type SetStateAction } from "react";
import type { Pin } from "../data/pin-row";
import { removePin } from "../data/pins-repository";
import { askDelete, keepPin, removed, writeChanged, writeFailed } from "./deletion-state";
import type { PanelState } from "./panel-state";
import type { RemoveControl } from "./SheetActions";

/** The deletion of the pin on the sheet: the request, then the reload, then what the panel shows. */
export function usePinDeletion(
  sheetPin: Pin | null,
  state: PanelState,
  reload: () => Promise<Pin[] | null>,
  setState: Dispatch<SetStateAction<PanelState>>,
): RemoveControl {
  const [removingId, setRemovingId] = useState<string | null>(null);
  const confirming = state.view.kind === "sheet" && state.view.confirmingDelete;

  async function remove(pin: Pin) {
    setRemovingId(pin.id);
    const result = await removePin(pin);
    if (result.status === "saved") {
      await reload();
      setState(removed);
    } else if (result.status === "conflict") {
      const pins = await reload();
      setState((current) => writeChanged(current, pins));
    } else {
      setState((current) => writeFailed(current, result.status));
    }
    setRemovingId(null);
  }

  return {
    confirming,
    removing: sheetPin !== null && removingId === sheetPin.id,
    onAsk: () => setState(askDelete),
    onKeep: () => setState(keepPin),
    onRemove: () => {
      if (sheetPin) void remove(sheetPin);
    },
  };
}
