import { useState } from "react";
import type { Pin, PinType } from "../data/pin-row";
import type { Place } from "./draft";
import { pinMarkers, type DraftMarker, type MarkerSpec } from "./markers";
import { panelActions } from "./panel-actions";
import { INITIAL_PANEL, shownPin, type Editor, type FocusRequest } from "./panel-state";
import { PIN_TYPES } from "./pin-types";
import type { PinsPanelProps } from "./PinsPanel";
import { usePinDeletion } from "./usePinDeletion";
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

function draftMarker(editor: Editor | null): DraftMarker | null {
  if (!editor) return null;
  return { pinId: editor.pinId, point: editor.draft.point, type: editor.draft.type };
}

export function usePinsPanel(siteId: string): PinsBoard {
  const userId = useSessionUser();
  const { load, deleted, reload } = usePins(siteId, userId);
  const [state, setState] = useState(INITIAL_PANEL);
  const [types, setTypes] = useState<ReadonlySet<PinType>>(() => new Set(PIN_TYPES));
  const actions = panelActions(setState);
  const pins = load.status === "loaded" ? load.pins : NO_PINS;
  const shown = visiblePins(pins, types);
  const sheetPin = shownPin(state, pins);
  const form = usePinForm(siteId, state, reload, setState);
  const { remove, restoring, onRestore } = usePinDeletion(sheetPin, state, reload, setState);

  return {
    markers: pinMarkers(shown, sheetPin?.id ?? null, draftMarker(form?.editor ?? null)),
    focus: state.focus,
    selectMarker: (id) => {
      const pin = pins.find((candidate) => candidate.id === id);
      if (pin) actions.select(pin);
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
      onSelect: actions.select,
      onBack: actions.back,
      sheetActions: userId && sheetPin ? { onEdit: () => actions.edit(sheetPin), remove } : null,
      onLastPinFocused: actions.lastPinFocused,
      addFocus: state.addFocus,
      onAdd: actions.startPlacing,
      onAddFocused: actions.addFocused,
      onRetry: () => void reload(),
      myDeletions: { pins: deleted, disabled: restoring, onRestore },
    },
  };
}
