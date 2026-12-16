import { useState, type Dispatch, type SetStateAction } from "react";
import type { Pin } from "../data/pin-row";
import { removePin, restorePin } from "../data/pins-repository";
import type { WriteResult } from "../data/write-result";
import {
  askDelete,
  keepPin,
  removed,
  restored,
  writeChanged,
  writeFailed,
  writeStarted,
} from "./deletion-state";
import type { PanelState } from "./panel-state";
import type { RemoveControl } from "../ui/SheetActions";

type SetPanel = Dispatch<SetStateAction<PanelState>>;

/** After a write: reload, then show what the answer says. The reload also rereads "Mes suppressions". */
async function settle(
  result: WriteResult<Pin>,
  reload: () => Promise<Pin[] | null>,
  setState: SetPanel,
  whenSaved: (state: PanelState, pins: Pin[] | null) => PanelState,
): Promise<void> {
  if (result.status === "saved") {
    const pins = await reload();
    setState((current) => whenSaved(current, pins));
  } else if (result.status === "conflict") {
    const pins = await reload();
    setState((current) => writeChanged(current, pins));
  } else {
    setState((current) => writeFailed(current, result.status));
  }
}

/** Deleting the pin on the sheet and putting back online a pin of "Mes suppressions". */
export function usePinDeletion(
  sheetPin: Pin | null,
  state: PanelState,
  reload: () => Promise<Pin[] | null>,
  setState: SetPanel,
): { remove: RemoveControl; restoring: boolean; onRestore: (pin: Pin) => void } {
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const confirming = state.view.kind === "sheet" && state.view.confirmingDelete;

  async function remove(pin: Pin) {
    setRemovingId(pin.id);
    setState(writeStarted);
    await settle(await removePin(pin), reload, setState, removed);
    setRemovingId(null);
  }

  async function restore(pin: Pin) {
    setRestoring(true);
    setState(writeStarted);
    await settle(await restorePin(pin), reload, setState, (current, pins) => {
      const fresh = pins?.find((candidate) => candidate.id === pin.id);
      return fresh ? restored(current, fresh) : current;
    });
    setRestoring(false);
  }

  return {
    remove: {
      confirming,
      removing: sheetPin !== null && removingId === sheetPin.id,
      onAsk: () => setState(askDelete),
      onKeep: () => setState(keepPin),
      onRemove: () => {
        if (sheetPin) void remove(sheetPin);
      },
    },
    restoring,
    onRestore: (pin) => void restore(pin),
  };
}
