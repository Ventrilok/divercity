import type { Pin } from "../data/pin-row";
import { selectPin, type PanelState } from "./panel-state";

/** The panel once the pins are known and a link names one: its sheet, or the news that it is gone. */
export function openLinkedPin(state: PanelState, pins: readonly Pin[], pinId: string): PanelState {
  const pin = pins.find((candidate) => candidate.id === pinId);
  if (pin) return selectPin(state, pin);
  return { ...state, notice: "missing", open: true };
}

/** The pin the address names: one still waiting for the pins, else the open sheet, else the pin being edited. */
export function linkedPinId(waitingPinId: string | null, state: PanelState): string | null {
  if (waitingPinId !== null) return waitingPinId;
  if (state.view.kind === "sheet") return state.view.pinId;
  return state.view.kind === "editor" ? state.view.editor.pinId : null;
}
