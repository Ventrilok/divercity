import { useState } from "react";
import type { Pin, PinType } from "../data/pin-row";
import { pinMarkers, type MarkerSpec } from "./markers";
import { panelActions } from "./panel-actions";
import { INITIAL_PANEL, selectPin, shownPin, type FocusRequest } from "./panel-state";
import { PIN_TYPES } from "./pin-types";
import type { PinsPanelProps } from "./PinsPanel";
import { usePins } from "./usePins";
import { useSessionUser } from "./useSessionUser";
import { visiblePins } from "./visible-pins";

export type PinsBoard = {
  markers: MarkerSpec[];
  focus: FocusRequest | null;
  selectMarker: (id: string) => void;
  placing: boolean;
  cancelPlacing: () => void;
  panel: PinsPanelProps;
};

const NO_PINS: readonly Pin[] = [];

export function usePinsPanel(siteId: string): PinsBoard {
  const { load, reload } = usePins(siteId);
  const userId = useSessionUser();
  const [state, setState] = useState(INITIAL_PANEL);
  const [types, setTypes] = useState<ReadonlySet<PinType>>(() => new Set(PIN_TYPES));
  const pins = load.status === "loaded" ? load.pins : NO_PINS;
  const shown = visiblePins(pins, types);
  const sheetPin = shownPin(state, pins);
  const actions = panelActions(setState);

  const select = (pin: Pin) => setState((current) => selectPin(current, pin));

  return {
    markers: pinMarkers(shown, sheetPin?.id ?? null, null),
    focus: state.focus,
    selectMarker: (id) => {
      const pin = pins.find((candidate) => candidate.id === id);
      if (pin) select(pin);
    },
    placing: state.placing !== null,
    cancelPlacing: actions.cancelPlacing,
    panel: {
      siteId,
      load,
      visiblePins: shown,
      types,
      onTypesChange: setTypes,
      open: state.open,
      sheetPin,
      lastPinId: state.lastPinId,
      userId,
      addFocus: state.addFocus,
      onToggle: actions.toggle,
      onSelect: select,
      onBack: actions.back,
      onLastPinFocused: actions.lastPinFocused,
      onAdd: actions.startPlacing,
      onRetry: reload,
    },
  };
}
