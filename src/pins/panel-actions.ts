import type { Dispatch, SetStateAction } from "react";
import type { Pin } from "../data/pin-row";
import type { Wgs84 } from "../lib/coords";
import type { Place } from "./draft";
import {
  addFocused,
  cancelPlacing,
  deselectPin,
  foldPanel,
  forgetLastPin,
  moveFromSheet,
  openEditor,
  placed,
  selectPin,
  showList,
  startPlacing,
  startPlacingAt,
  togglePanel,
  type PanelState,
} from "./panel-state";

/** The callbacks that only apply a state change to the panel. */
export function panelActions(setState: Dispatch<SetStateAction<PanelState>>) {
  return {
    toggle: () => setState(togglePanel),
    fold: () => setState(foldPanel),
    deselect: () => setState(deselectPin),
    back: () => setState(showList),
    select: (pin: Pin) => setState((current) => selectPin(current, pin)),
    edit: (pin: Pin) => setState((current) => openEditor(current, pin)),
    move: (pin: Pin) => setState((current) => moveFromSheet(current, pin)),
    startPlacing: () => setState((current) => startPlacing(current, "new")),
    startPlacingAt: (point: Wgs84) => setState((current) => startPlacingAt(current, point)),
    cancelPlacing: () => setState(cancelPlacing),
    place: (place: Place) => setState((current) => placed(current, place)),
    addFocused: () => setState(addFocused),
    lastPinFocused: () => setState(forgetLastPin),
  };
}
