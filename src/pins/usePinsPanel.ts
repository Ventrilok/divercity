import { useState } from "react";
import type { Pin, PinType } from "../data/pin-row";
import type { Place } from "./draft";
import { pinMarkers, type DraftMarker, type MarkerSpec } from "./markers";
import { panelActions } from "./panel-actions";
import { INITIAL_PANEL, selectPin, shownPin, type FocusRequest } from "./panel-state";
import { PIN_TYPES } from "./pin-types";
import type { PinsPanelProps } from "./PinsPanel";
import { usePinForm } from "./usePinForm";
import { usePins } from "./usePins";
import { useSessionUser } from "./useSessionUser";
import { visiblePins } from "./visible-pins";

export type PinsBoard = {
  markers: MarkerSpec[];
  focus: FocusRequest | null;
  selectMarker: (id: string) => void;
  placing: boolean;
  /** `null` unless a signed-in diver can place a pin. */
  place: ((place: Place) => void) | null;
  cancelPlacing: () => void;
  panel: PinsPanelProps;
};

const NO_PINS: readonly Pin[] = [];

export function usePinsPanel(siteId: string): PinsBoard {
  const { load, reload } = usePins(siteId);
  const userId = useSessionUser();
  const [state, setState] = useState(INITIAL_PANEL);
  const [types, setTypes] = useState<ReadonlySet<PinType>>(() => new Set(PIN_TYPES));
  const actions = panelActions(setState);
  const pins = load.status === "loaded" ? load.pins : NO_PINS;
  const shown = visiblePins(pins, types);
  const sheetPin = shownPin(state, pins);
  const form = usePinForm(siteId, state, reload, setState);
  const editor = form?.editor ?? null;
  const draft: DraftMarker | null = editor && {
    pinId: editor.pinId,
    point: editor.draft.point,
    type: editor.draft.type,
  };

  const select = (pin: Pin) => setState((current) => selectPin(current, pin));

  return {
    markers: pinMarkers(shown, sheetPin?.id ?? null, draft),
    focus: state.focus,
    selectMarker: (id) => {
      const pin = pins.find((candidate) => candidate.id === id);
      if (pin) select(pin);
    },
    placing: state.placing !== null,
    place: userId ? actions.place : null,
    cancelPlacing: actions.cancelPlacing,
    panel: {
      siteId,
      load,
      visiblePins: shown,
      types,
      onTypesChange: setTypes,
      open: state.open,
      sheetPin,
      form,
      notice: state.notice,
      userId,
      lastPinId: state.lastPinId,
      onToggle: actions.toggle,
      onSelect: select,
      onBack: actions.back,
      onLastPinFocused: actions.lastPinFocused,
      addFocus: state.addFocus,
      onAdd: actions.startPlacing,
      onAddFocused: actions.addFocused,
      onRetry: () => void reload(),
    },
  };
}
