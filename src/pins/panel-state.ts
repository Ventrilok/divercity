import type { Pin } from "../data/pin-row";
import type { Wgs84 } from "../lib/coords";

/** A request to centre the map on a point; a new key makes a repeated point count as a new request. */
export type FocusRequest = { point: Wgs84; key: number };
export type PanelView = { kind: "list" } | { kind: "sheet"; pinId: string };
export type PanelState = {
  view: PanelView;
  open: boolean;
  focus: FocusRequest | null;
  lastPinId: string | null;
};

export const INITIAL_PANEL: PanelState = {
  view: { kind: "list" },
  open: false,
  focus: null,
  lastPinId: null,
};

export function togglePanel(state: PanelState): PanelState {
  return { ...state, open: !state.open };
}

export function selectPin(state: PanelState, pin: Pin): PanelState {
  return {
    view: { kind: "sheet", pinId: pin.id },
    open: true,
    focus: { point: pin.point, key: (state.focus?.key ?? 0) + 1 },
    lastPinId: pin.id,
  };
}

export function showList(state: PanelState): PanelState {
  return { ...state, view: { kind: "list" } };
}

export function shownPin(state: PanelState, pins: readonly Pin[]): Pin | null {
  const { view } = state;
  if (view.kind !== "sheet") return null;
  return pins.find((pin) => pin.id === view.pinId) ?? null;
}
