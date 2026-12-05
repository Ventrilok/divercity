import { useState } from "react";
import type { Pin } from "../data/pin-row";
import { pinMarkers, type MarkerSpec } from "./markers";
import { INITIAL_PANEL, selectPin, shownPin, togglePanel } from "./panel-state";
import type { PinsPanelProps } from "./PinsPanel";
import { usePins } from "./usePins";

export type PinsBoard = {
  markers: MarkerSpec[];
  selectMarker: (id: string) => void;
  panel: PinsPanelProps;
};

const NO_PINS: readonly Pin[] = [];

export function usePinsPanel(siteId: string): PinsBoard {
  const { load, reload } = usePins(siteId);
  const [state, setState] = useState(INITIAL_PANEL);
  const pins = load.status === "loaded" ? load.pins : NO_PINS;
  const sheetPin = shownPin(state, pins);

  const select = (pin: Pin) => setState((current) => selectPin(current, pin));

  return {
    markers: pinMarkers(pins, sheetPin?.id ?? null),
    selectMarker: (id) => {
      const pin = pins.find((candidate) => candidate.id === id);
      if (pin) select(pin);
    },
    panel: {
      load,
      open: state.open,
      lastPinId: state.lastPinId,
      onToggle: () => setState(togglePanel),
      onSelect: select,
      onRetry: reload,
    },
  };
}
