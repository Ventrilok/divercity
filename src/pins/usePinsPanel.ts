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
  type Choosing,
  type Editor,
  type FocusRequest,
  type Notice,
  type PanelState,
} from "./panel-state";
import { PIN_TYPES } from "./pin-types";
import type { PinsPanelProps } from "./PinsPanel";
import type { PinSheetActions, PinSheetProps } from "./PinSheet";
import type { MyDeletionsProps } from "./MyDeletions";
import type { PinTypeFilterProps } from "./PinTypeFilter";
import { linkedPinId } from "./linked-pin";
import { actOnPin, pinById } from "./menu-state";
import { useLinkedPin } from "./useLinkedPin";
import { usePinDeletion } from "./usePinDeletion";
import { usePinForm, type FormSites } from "./usePinForm";
import { useShare, type PinShare } from "./useShare";
import { usePins, type PinsLoad } from "./usePins";
import { useSessionUser } from "./useSessionUser";
import { visiblePins, withChosen } from "./visible-pins";

/** A new pin's form, from « + Ajouter » on the map. */
export type PinAddProps = {
  /** Changes each time focus must come back to the button; 0 once it is back. */
  focusKey: number;
  onAdd: () => void;
  /** Called once the button took the focus: the request is spent. */
  onFocused: () => void;
};

export type PinsBoard = {
  load: PinsLoad;
  /** The pins the type filter shows. */
  visiblePins: readonly Pin[];
  /** A pin chosen in the search or on the pins page: its short card or its sheet opens and the map comes to it. */
  selectPin: (pin: Pin, choosing?: Choosing) => void;
  /** How the last share of the chosen pin went, wherever its sheet shows. */
  shareStatus: ShareStatus;
  /** With the name of the pin's site, `null` until the sites are read. */
  markers: (MarkerSpec & { place: string | null })[];
  focus: FocusRequest | null;
  /** The map has moved to this `focus`, or to a site's before it: a request made since then stays. */
  focused: () => void;
  /** A pin chosen on the map, which stays still. */
  selectMarker: (id: string, choosing?: Choosing) => void;
  /** The form's point follows the map, under the mark at its centre. */
  placing: boolean;
  /** `null` unless a signed-in diver can place a pin: the point under the mark, each time the map moves. */
  place: ((place: Place) => void) | null;
  /** `null` unless a signed-in diver can place a pin: « Ajouter une épingle » in a point's menu opens a form there. */
  placeStart: ((point: Wgs84) => void) | null;
  /** « Modifier » in a pin's menu; `null` for a visitor. A pin gone meanwhile is left alone. */
  editPin: ((id: string) => void) | null;
  /** « Supprimer » in a pin's menu: it asks first; `null` for a visitor. A pin gone meanwhile is left alone. */
  askDeletePin: ((id: string) => void) | null;
  /** « Partager » in a pin's menu, for everyone. A pin gone meanwhile is left alone. */
  sharePin: (id: string) => void;
  /** A point the chosen pin's sheet asked to measure from; the map starts the measure, then calls `measured`. */
  measureFrom: Wgs84 | null;
  measured: () => void;
  /** Folds the panel so the whole map can be touched. */
  fold: () => void;
  /** Another form is in progress, such as a site's: the diver is asked to finish it first. */
  askToFinish: () => void;
  /** A touch on the map outside any pin: the open sheet closes. */
  deselect: () => void;
  /** `null` unless a signed-in diver can add a pin: not while a form is open or opening. */
  add: PinAddProps | null;
  /** The types shown on the map and on the pins page. */
  filter: PinTypeFilterProps;
  /** The pins page's export and, for a diver, the pins they deleted. */
  myDeletions: MyDeletionsProps;
  /** What the map tells the diver about the pins, at its foot. */
  notice: Notice | null;
  /** Reads the pins and the sites again after a failed read. */
  retry: () => void;
  panel: PinsPanelProps;
  /** The pin the address names: one still waiting for the pins, else the open sheet, else the pin being edited. */
  linkedPinId: string | null;
};

const NO_PINS: readonly Pin[] = [];

function markersOf(
  shown: readonly Pin[],
  chosen: Pin | null,
  editor: Editor | null,
  placing: PanelState["placing"],
): MarkerSpec[] {
  const draft = editor && {
    pinId: editor.pinId,
    point: editor.draft.point,
    type: editor.draft.type,
  };
  return pinMarkers(withChosen(shown, chosen), chosen?.id ?? null, draft, placing);
}

const siteNameOf = ({ sites }: FormSites, siteId: string) =>
  sites.find(({ id }) => id === siteId)?.name ?? null;

const withSiteNames = (markers: MarkerSpec[], sites: FormSites) =>
  markers.map((marker) => ({ ...marker, place: siteNameOf(sites, marker.siteId) }));

type SheetControls = {
  sites: FormSites;
  remove: PinSheetActions["remove"];
  share: PinShare;
  askMeasure: (point: Wgs84) => void;
  pins: readonly Pin[];
};

/** The chosen pin's sheet: a visitor, `null`, is invited to sign in; while the session is unknown, neither. */
function sheetOf(
  pin: Pin | null,
  userId: string | null | undefined,
  actions: ReturnType<typeof panelActions>,
  { sites, remove, share, askMeasure, pins }: SheetControls,
): PinSheetProps | null {
  if (!pin) return null;
  const edit = { onEdit: () => actions.edit(pin), onMove: () => actions.move(pin), remove };
  return {
    pin,
    siteName: siteNameOf(sites, pin.siteId),
    sitePinCount: pins.filter((other) => other.siteId === pin.siteId).length,
    onClose: actions.back,
    actions: userId ? edit : null,
    invite: userId === null,
    // The sheet closes so it hides neither the measure nor the pins around it.
    onMeasure: () => {
      askMeasure(pin.point);
      actions.deselect();
    },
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
): PinsBoard["sharePin"] {
  return (id) => {
    const pin = pinById(pins, id);
    actions.openFromMenu(pin);
    if (pin && !formOpen) share(pin);
  };
}

export function usePinsPanel(requestedPinId: string | null, sites: FormSites): PinsBoard {
  const userId = useSessionUser();
  const { load, deleted, reload, put } = usePins(userId);
  const [state, setState] = useState(INITIAL_PANEL);
  const [measureFrom, askMeasure] = useState<Wgs84 | null>(null);
  const [types, setTypes] = useState<ReadonlySet<PinType>>(() => new Set(PIN_TYPES));
  const actions = panelActions(setState);
  const waitingPinId = useLinkedPin(requestedPinId, load, setState);
  const pins = load.status === "loaded" ? load.pins : NO_PINS;
  const shown = visiblePins(pins, types);
  const sheetPin = shownPin(state, pins);
  const form = usePinForm(state, { reload, put }, setState, sites);
  const share = useShare(sheetPin);
  const { remove, restoring, onRestore } = usePinDeletion(sheetPin, state, reload, setState);

  return {
    load,
    visiblePins: shown,
    selectPin: actions.goTo,
    shareStatus: share.status,
    markers: withSiteNames(markersOf(shown, sheetPin, form?.editor ?? null, state.placing), sites),
    focus: state.focus,
    focused: () => actions.focused(state.focus),
    selectMarker: (id, choosing) => actOnPin(pins, id, (pin) => actions.select(pin, choosing)),
    placing: state.placing !== null,
    place: userId ? (place) => actions.place(place, sites.sites) : null,
    placeStart: userId ? actions.startPlacingAt : null,
    ...pinMenuOf(userId, pins, actions),
    sharePin: sharePinOf(pins, form !== null, actions, share.share),
    measureFrom,
    measured: () => askMeasure(null),
    fold: actions.fold,
    askToFinish: actions.askToFinish,
    deselect: actions.deselect,
    add: addOf(userId, state, form !== null, actions),
    linkedPinId: linkedPinId(waitingPinId, state),
    filter: { types, allPins: pins, onChange: setTypes },
    myDeletions: { pins: deleted, disabled: restoring, onRestore },
    notice: state.notice,
    retry: () => {
      void reload();
      void sites.reload();
    },
    panel: {
      open: state.open,
      onToggle: actions.toggle,
      sheet: sheetOf(sheetPin, userId, actions, { sites, remove, share, askMeasure, pins }),
      form,
    },
  };
}
