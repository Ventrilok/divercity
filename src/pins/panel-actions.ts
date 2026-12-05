import type { Dispatch, SetStateAction } from "react";
import type { Place } from "./draft";
import {
  cancelEditor,
  cancelPlacing,
  forgetLastPin,
  placed,
  showList,
  startPlacing,
  togglePanel,
  type PanelState,
} from "./panel-state";

/** The callbacks that only apply a state change to the panel. */
export function panelActions(setState: Dispatch<SetStateAction<PanelState>>) {
  return {
    toggle: () => setState(togglePanel),
    back: () => setState(showList),
    startPlacing: () => setState((current) => startPlacing(current, "new")),
    cancelPlacing: () => setState(cancelPlacing),
    place: (place: Place) => setState((current) => placed(current, place)),
    cancelEditor: () => setState(cancelEditor),
    lastPinFocused: () => setState(forgetLastPin),
  };
}
