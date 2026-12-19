import type { Pin } from "../data/pin-row";
import type { WriteFailure } from "../data/write-result";
import { goToPin, type Notice, type PanelState } from "./panel-state";

function withConfirmation(state: PanelState, confirmingDelete: boolean): PanelState {
  if (state.view.kind !== "sheet") return state;
  return { ...state, view: { ...state.view, confirmingDelete }, notice: null };
}

export function askDelete(state: PanelState): PanelState {
  return withConfirmation(state, true);
}

/** The question is dropped, and so is the failure it may have come with. */
export function keepPin(state: PanelState): PanelState {
  return withConfirmation(state, false);
}

/** The answer of a write arrives later: a form opened meanwhile is never closed nor told anything. */
function whenNoForm(state: PanelState, change: () => PanelState): PanelState {
  return state.view.kind === "editor" ? state : change();
}

/** A deletion or a restore starts: the last notice goes, so an outcome that repeats shows up afresh. */
export function writeStarted(state: PanelState): PanelState {
  return { ...state, notice: null };
}

/** The list comes back, and the keyboard goes to "Add a pin". */
export function removed(state: PanelState): PanelState {
  return whenNoForm(state, () => ({
    ...state,
    view: { kind: "list" },
    open: true,
    notice: "removed",
    addFocus: state.addFocus + 1,
  }));
}

/** The restored pin opens as if the diver had chosen it on the pins page, with the keyboard on its title. */
export function restored(state: PanelState, pin: Pin): PanelState {
  return whenNoForm(state, () => goToPin(state, pin));
}

/**
 * The write was refused because the pin changed: the panel shows what was reloaded. A pin that left the
 * list goes back to the list; a failed reload says nothing about the pin, so the sheet stays.
 */
export function writeChanged(state: PanelState, pins: readonly Pin[] | null): PanelState {
  return whenNoForm(state, () => {
    const { view } = state;
    const gone = view.kind === "sheet" && pins && !pins.some((pin) => pin.id === view.pinId);
    const shown = gone ? { kind: "list" as const } : view;
    const calm = shown.kind === "sheet" ? { ...shown, confirmingDelete: false } : shown;
    return { ...state, view: calm, notice: "changed" };
  });
}

// Only a restore meets a missing site, or a site whose entry moved more than 1 km away: retrying would never help,
// so it is said plainly. The others read as a plain failure (a conflict never comes here).
const NOTICE_OF_FAILURE: Partial<Record<WriteFailure, Notice>> = {
  "in-use": "siteGone",
  refused: "tooFar",
  limited: "limited",
  "signed-out": "signed-out",
};

/** Any other failure shows the text the form uses for it. */
export function writeFailed(state: PanelState, failure: WriteFailure): PanelState {
  const notice = NOTICE_OF_FAILURE[failure] ?? "failed";
  return whenNoForm(state, () => ({ ...state, notice }));
}
