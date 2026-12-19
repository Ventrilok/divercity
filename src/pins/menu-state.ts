import type { Pin } from "../data/pin-row";
import { askDelete } from "./deletion-state";
import {
  askToFinishEditing,
  openEditor,
  selectPin,
  type Choosing,
  type PanelState,
} from "./panel-state";

// A form already open is never replaced, whatever the menu was opened on, the marker of the new pin being made
// included: the diver is only asked to finish it. Otherwise the menu first does what a tap on the pin does (its
// sheet opens and the map comes to it), then its action; a pin gone since the menu opened (`undefined`) is left
// alone.
function fromPinSheet(
  state: PanelState,
  pin: Pin | undefined,
  then: (sheet: PanelState, pin: Pin) => PanelState,
  choosing?: Choosing,
): PanelState {
  if (state.view.kind === "editor") return askToFinishEditing(state);
  return pin ? then(selectPin(state, pin, choosing), pin) : state;
}

/** « Modifier » in a pin's menu: its sheet, then its form. */
export function editFromMenu(
  state: PanelState,
  pin: Pin | undefined,
  choosing?: Choosing,
): PanelState {
  return fromPinSheet(state, pin, openEditor, choosing);
}

/**
 * « Supprimer » in a pin's menu: its whole sheet, unfolded, with the deletion question asked. The menu never
 * deletes.
 */
export function askDeleteFromMenu(state: PanelState, pin: Pin | undefined): PanelState {
  return fromPinSheet(state, pin, askDelete, { open: true });
}

/** « Partager » in a pin's menu: its short card or its sheet, where the share's status shows. */
export function openFromMenu(
  state: PanelState,
  pin: Pin | undefined,
  choosing?: Choosing,
): PanelState {
  return fromPinSheet(state, pin, (sheet) => sheet, choosing);
}

/** The pin with that id, or `undefined` once it is gone (deleted meanwhile) or when there is none (a new pin). */
export function pinById(pins: readonly Pin[], id: string): Pin | undefined {
  return pins.find((candidate) => candidate.id === id);
}

/** The pin a marker tap opens, acted on; a pin gone meanwhile is left alone. */
export function actOnPin(pins: readonly Pin[], id: string, act: (pin: Pin) => void): void {
  const pin = pinById(pins, id);
  if (pin) act(pin);
}
