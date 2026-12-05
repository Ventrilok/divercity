import type { Dispatch, SetStateAction } from "react";
import {
  cancelPlacing,
  forgetLastPin,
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
    lastPinFocused: () => setState(forgetLastPin),
  };
}
