import type { Dispatch, SetStateAction } from "react";
import type { Pin } from "../data/pin-row";
import type { Site } from "../data/site-row";
import type { Wgs84 } from "../lib/coords";
import type { Place } from "./draft";
import { askDeleteFromMenu, editFromMenu, openFromMenu } from "./menu-state";
import {
  addFocused,
  askToFinishEditing,
  deselectPin,
  focused,
  foldPanel,
  goToPin,
  moveFromSheet,
  openEditor,
  placed,
  selectPin,
  showList,
  startPlacing,
  startPlacingAt,
  togglePanel,
  type Choosing,
  type FocusRequest,
  type PanelState,
} from "./panel-state";

/** The callbacks that only apply a state change to the panel. */
export function panelActions(setState: Dispatch<SetStateAction<PanelState>>) {
  return {
    toggle: () => setState(togglePanel),
    fold: () => setState(foldPanel),
    askToFinish: () => setState(askToFinishEditing),
    deselect: () => setState(deselectPin),
    back: () => setState(showList),
    select: (pin: Pin, choosing?: Choosing) =>
      setState((current) => selectPin(current, pin, choosing)),
    goTo: (pin: Pin, choosing?: Choosing) => setState((current) => goToPin(current, pin, choosing)),
    edit: (pin: Pin) => setState((current) => openEditor(current, pin)),
    move: (pin: Pin) => setState((current) => moveFromSheet(current, pin)),
    editFromMenu: (pin: Pin | undefined, choosing?: Choosing) =>
      setState((current) => editFromMenu(current, pin, choosing)),
    askDeleteFromMenu: (pin: Pin | undefined) =>
      setState((current) => askDeleteFromMenu(current, pin)),
    openFromMenu: (pin: Pin | undefined, choosing?: Choosing) =>
      setState((current) => openFromMenu(current, pin, choosing)),
    startPlacing: () => setState((current) => startPlacing(current, "new")),
    startPlacingAt: (point: Wgs84) => setState((current) => startPlacingAt(current, point)),
    place: (place: Place, sites: readonly Site[]) =>
      setState((current) => placed(current, place, sites)),
    addFocused: () => setState(addFocused),
    focused: (served: FocusRequest | null) => setState((current) => focused(current, served)),
  };
}
