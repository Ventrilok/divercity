import { useState } from "react";
import type { Pin, PinType } from "../data/pin-row";
import type { Wgs84 } from "../lib/coords";
import type { ShareStatus } from "../lib/share-or-copy";
import type { Place } from "./draft";
import { pinMarkers, type MarkerSpec } from "./markers";
import { panelActions } from "./panel-actions";
import {
  INITIAL_PANEL,
  shownPin,
  type Editor,
  type FocusRequest,
  type Notice,
  type PanelState,
} from "./panel-state";
import { PIN_TYPES } from "./pin-types";
import type { PinAddProps } from "./PinAdd";
import type { PinsPanelProps } from "./PinsPanel";
import type { PinSheetProps } from "./PinSheet";
import type { MyDeletionsProps } from "./MyDeletions";
import type { PinTypeFilterProps } from "./PinTypeFilter";
import type { SheetActionsProps } from "./SheetActions";
import { linkedPinId } from "./linked-pin";
import { actOnPin, pinById } from "./menu-state";
import { useLinkedPin } from "./useLinkedPin";
import { usePinDeletion } from "./usePinDeletion";
import { usePinForm } from "./usePinForm";
import { useShare, type PinShare } from "./useShare";
import { usePins, type PinsLoad } from "./usePins";
import { useSessionUser } from "./useSessionUser";
import { visiblePins } from "./visible-pins";

export type PinsBoard = {
  load: PinsLoad;
  /** The pins the type filter shows. */
  visiblePins: readonly Pin[];
  /** A pin chosen, here or on the pins page: its sheet opens and the map comes to it. */
  selectPin: (pin: Pin) => void;
  /** How the last share of the chosen pin went, wherever its sheet shows. */
  shareStatus: ShareStatus;
  markers: MarkerSpec[];
  focus: FocusRequest | null;
  /** The map has moved to `focus`. */
  focused: () => void;
  selectMarker: (id: string) => void;
  placing: boolean;
  /** `null` unless a signed-in diver can place a pin. */
  place: ((place: Place) => void) | null;
  /** `null` unless a signed-in diver can place a pin: « Ajouter une épingle » in a point's menu starts a placement there. */
  placeStart: ((point: Wgs84) => void) | null;
  /** « Modifier » in a pin's menu; `null` for a visitor. A pin gone meanwhile is left alone. */
  editPin: ((id: string) => void) | null;
  /** « Supprimer » in a pin's menu: it asks first; `null` for a visitor. A pin gone meanwhile is left alone. */
  askDeletePin: ((id: string) => void) | null;
  /** « Partager » in a pin's menu, for everyone. A pin gone meanwhile is left alone. */
  sharePin: (id: string) => void;
  cancelPlacing: () => void;
  /** Folds the panel so the whole map can be touched. */
  fold: () => void;
  /** A touch on the map outside any pin: the open sheet closes. */
  deselect: () => void;
  /** `null` unless a signed-in diver can start a placement: not while placing, not while a form is open. */
  add: PinAddProps | null;
  /** The types shown on the map and on the pins page. */
  filter: PinTypeFilterProps;
  /** The pins page's export and, for a diver, the pins they deleted. */
  siteId: string;
  myDeletions: MyDeletionsProps;
  /** What the map tells the diver about the pins, at its foot. */
  notice: Notice | null;
  /** Reads the pins again after a failed read. */
  retry: () => void;
  panel: PinsPanelProps;
  /** The pin the address names: one still waiting for the pins, else the open sheet, else the pin being edited. */
  linkedPinId: string | null;
};

const NO_PINS: readonly Pin[] = [];

function markersOf(
  shown: readonly Pin[],
  selectedId: string | null,
  editor: Editor | null,
  placing: PanelState["placing"],
): MarkerSpec[] {
  const draft = editor && {
    pinId: editor.pinId,
    point: editor.draft.point,
    type: editor.draft.type,
  };
  return pinMarkers(shown, selectedId, draft, placing);
}

/** The chosen pin's sheet: a visitor, `null`, is invited to sign in; while the session is unknown, neither. */
function sheetOf(
  pin: Pin | null,
  userId: string | null | undefined,
  actions: ReturnType<typeof panelActions>,
  { remove, share }: { remove: SheetActionsProps["remove"]; share: PinShare },
): PinSheetProps | null {
  if (!pin) return null;
  const edit = { onEdit: () => actions.edit(pin), onMove: () => actions.move(pin), remove };
  return {
    pin,
    onClose: actions.back,
    actions: userId ? edit : null,
    invite: userId === null,
    onShare: () => share.share(pin),
    shareStatus: share.status,
  };
}

function addOf(
  userId: string | null | undefined,
  state: PanelState,
  formOpen: boolean,
  actions: ReturnType<typeof panelActions>,
): PinAddProps | null {
  if (!userId || state.placing !== null || formOpen) return null;
  return { focusKey: state.addFocus, onAdd: actions.startPlacing, onFocused: actions.addFocused };
}

function pinMenuOf(
  userId: string | null | undefined,
  pins: readonly Pin[],
  actions: ReturnType<typeof panelActions>,
): Pick<PinsBoard, "editPin" | "askDeletePin"> {
  if (!userId) return { editPin: null, askDeletePin: null };
  return {
    editPin: (id) => actions.editFromMenu(pinById(pins, id)),
    askDeletePin: (id) => actions.askDeleteFromMenu(pinById(pins, id)),
  };
}

/**
 * « Partager » in a pin's menu: its sheet opens, then the share starts in the same click, as the system share
 * sheet needs the diver's gesture. An open form, the new pin's own marker included, only gets the request to
 * finish it, and nothing is shared; a pin gone meanwhile is left alone.
 */
function sharePinOf(
  pins: readonly Pin[],
  formOpen: boolean,
  actions: ReturnType<typeof panelActions>,
  share: (pin: Pin) => void,
): (id: string) => void {
  return (id) => {
    const pin = pinById(pins, id);
    actions.openFromMenu(pin);
    if (pin && !formOpen) share(pin);
  };
}

export function usePinsPanel(siteId: string, requestedPinId: string | null): PinsBoard {
  const userId = useSessionUser();
  const { load, deleted, reload } = usePins(siteId, userId);
  const [state, setState] = useState(INITIAL_PANEL);
  const [types, setTypes] = useState<ReadonlySet<PinType>>(() => new Set(PIN_TYPES));
  const actions = panelActions(setState);
  const waitingPinId = useLinkedPin(requestedPinId, load, setState);
  const pins = load.status === "loaded" ? load.pins : NO_PINS;
  const shown = visiblePins(pins, types);
  const sheetPin = shownPin(state, pins);
  const form = usePinForm(siteId, state, reload, setState);
  const sheetShare = useShare(sheetPin);
  const { remove, restoring, onRestore } = usePinDeletion(sheetPin, state, reload, setState);

  return {
    load,
    visiblePins: shown,
    selectPin: actions.select,
    shareStatus: sheetShare.status,
    markers: markersOf(shown, sheetPin?.id ?? null, form?.editor ?? null, state.placing),
    focus: state.focus,
    focused: actions.focused,
    selectMarker: (id) => actOnPin(pins, id, actions.select),
    placing: state.placing !== null,
    place: userId ? actions.place : null,
    placeStart: userId ? actions.startPlacingAt : null,
    ...pinMenuOf(userId, pins, actions),
    sharePin: sharePinOf(pins, form !== null, actions, sheetShare.share),
    cancelPlacing: actions.cancelPlacing,
    fold: actions.fold,
    deselect: actions.deselect,
    add: addOf(userId, state, form !== null, actions),
    linkedPinId: linkedPinId(waitingPinId, state),
    filter: { types, allPins: pins, onChange: setTypes },
    siteId,
    myDeletions: { pins: deleted, disabled: restoring, onRestore },
    notice: state.notice,
    retry: () => void reload(),
    panel: {
      load,
      visiblePins: shown,
      lastPinId: state.lastPinId,
      onSelect: actions.select,
      onLastPinFocused: actions.lastPinFocused,
      open: state.open,
      onToggle: actions.toggle,
      sheet: sheetOf(sheetPin, userId, actions, { remove, share: sheetShare }),
      form,
    },
  };
}
