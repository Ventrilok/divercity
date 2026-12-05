import type { Pin } from "../data/pin-row";
import type { Wgs84 } from "../lib/coords";
import { newDraft, type PinDraft, type Place } from "./draft";

/** A request to centre the map on a point; a new key makes a repeated point count as a new request. */
export type FocusRequest = { point: Wgs84; key: number };
export type Editor = { pinId: string | null; base: Pin | null; draft: PinDraft };
export type PanelView =
  { kind: "list" } | { kind: "sheet"; pinId: string } | { kind: "editor"; editor: Editor };
export type Notice = "finishEditing"; // later tasks add their own
export type PanelState = {
  view: PanelView;
  open: boolean;
  focus: FocusRequest | null;
  lastPinId: string | null;
  /** Counts the requests to focus "Add a pin": after leaving placement or a form, focus returns there. */
  addFocus: number;
  placing: "new" | "move" | null;
  notice: Notice | null;
};

export const INITIAL_PANEL: PanelState = {
  view: { kind: "list" },
  open: false,
  focus: null,
  lastPinId: null,
  addFocus: 0,
  placing: null,
  notice: null,
};

export function togglePanel(state: PanelState): PanelState {
  return { ...state, open: !state.open };
}

export function selectPin(state: PanelState, pin: Pin): PanelState {
  // A form in progress is never replaced by a sheet: the diver is asked to finish it first.
  if (state.view.kind === "editor") return { ...state, notice: "finishEditing" };
  return {
    ...state,
    view: { kind: "sheet", pinId: pin.id },
    open: true,
    focus: { point: pin.point, key: (state.focus?.key ?? 0) + 1 },
    lastPinId: pin.id,
    placing: null,
    notice: null,
  };
}

// The panel folds so the whole map can be touched.
export function startPlacing(state: PanelState, purpose: "new" | "move"): PanelState {
  return { ...state, placing: purpose, open: false, notice: null };
}

export function cancelPlacing(state: PanelState): PanelState {
  return { ...state, placing: null, open: true, addFocus: state.addFocus + 1 };
}

export function placed(state: PanelState, place: Place): PanelState {
  if (state.placing !== "new") return state;
  const editor: Editor = { pinId: null, base: null, draft: newDraft(place) };
  return { ...state, view: { kind: "editor", editor }, placing: null, open: true };
}

export function cancelEditor(state: PanelState): PanelState {
  return { ...state, view: { kind: "list" }, notice: null, addFocus: state.addFocus + 1 };
}

// The list has put the keyboard back on the pin the diver left: later remounts must not do it again.
export function forgetLastPin(state: PanelState): PanelState {
  return { ...state, lastPinId: null };
}

export function showList(state: PanelState): PanelState {
  return { ...state, view: { kind: "list" } };
}

export function shownPin(state: PanelState, pins: readonly Pin[]): Pin | null {
  const { view } = state;
  if (view.kind !== "sheet") return null;
  return pins.find((pin) => pin.id === view.pinId) ?? null;
}
