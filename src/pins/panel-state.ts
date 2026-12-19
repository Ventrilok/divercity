import type { Pin } from "../data/pin-row";
import type { Site } from "../data/site-row";
import type { WriteFailure } from "../data/write-result";
import type { Wgs84 } from "../lib/coords";
import { samePoint } from "../lib/same-point";
import { unlessServed } from "../lib/unless-served";
import type { PinField } from "./changed-fields";
import {
  depthAwaited,
  draftFromPin,
  followedDraft,
  movedDraft,
  newDraft,
  restoredDraft,
  type PinDraft,
  type Place,
} from "./draft";

/**
 * A request to centre the map on a point; a new key makes a repeated point count as a new request. `instant` moves
 * the map at once, with no easing; `zoom` is the zoom to show the point at, the map's own without it.
 */
export type FocusRequest = { point: Wgs84; key: number; instant?: boolean; zoom?: number };
/** Someone else changed the pin (`fields` may be empty: only its date moved) or deleted it. */
export type Conflict = { kind: "changed"; fields: PinField[] } | { kind: "deleted" };
export type Editor = {
  pinId: string | null;
  base: Pin | null;
  draft: PinDraft;
  /** Why the last save did not go through; the draft is kept. */
  failure: WriteFailure | null;
  /** Why the last save found the pin changed; it stays until the next save or cancel. */
  conflict: Conflict | null;
  /** The diver chose the site: a new pin's site no longer follows its point. */
  siteChosen: boolean;
  /** The diver emptied the depth: a new pin gets no suggestion again until its point moves. */
  depthCleared: boolean;
  /** The pin's whole sheet showed before the form, not its short card: « Annuler » gives back the one that did. */
  fromSheet: boolean;
};
// A form just opened.
const UNTOUCHED = { failure: null, conflict: null, siteChosen: false, depthCleared: false };
/**
 * How a pin is chosen: `zoom` is the zoom the map goes to it at; `open` shows its whole sheet at once, as when the panel holds
 * a site's.
 */
export type Choosing = { zoom?: number; open?: boolean };
export type PanelView =
  | { kind: "list" }
  | { kind: "sheet"; pinId: string; confirmingDelete: boolean }
  | { kind: "editor"; editor: Editor };
/** What the panel tells the diver, above whichever view is open. */
export type Notice =
  | "finishEditing"
  | "removed"
  | "changed"
  | "siteGone"
  | "tooFar"
  | "limited"
  | "signed-out"
  | "failed"
  | "missing";
export type PanelState = {
  view: PanelView;
  /** Unfolded: the panel holds the whole sheet; folded, the map shows the pin's short card. */
  open: boolean;
  focus: FocusRequest | null;
  /** A pending request to focus "Add a pin" (0 when none): after leaving a new pin's form, focus returns there. */
  addFocus: number;
  /** The form's point follows the map, under the mark at its centre: a new pin's, or a pin's after « Déplacer ». */
  placing: "new" | "move" | null;
  notice: Notice | null;
};

export const INITIAL_PANEL: PanelState = {
  view: { kind: "list" },
  open: false,
  focus: null,
  addFocus: 0,
  placing: null,
  notice: null,
};

export function togglePanel(state: PanelState): PanelState {
  return { ...state, open: !state.open };
}

/** A form in progress is never replaced: the diver is asked to finish it first. */
export function askToFinishEditing(state: PanelState): PanelState {
  // Folded, the panel would hide the request.
  return { ...state, notice: "finishEditing", open: true };
}

/** Unfolded on a sheet, the panel shows the new one; otherwise the map shows the pin's short card. The map stays still. */
export function selectPin(state: PanelState, pin: Pin, choosing: Choosing = {}): PanelState {
  // A form in progress is never replaced by a sheet.
  if (state.view.kind === "editor") return askToFinishEditing(state);
  return {
    ...state,
    view: { kind: "sheet", pinId: pin.id, confirmingDelete: false },
    open: choosing.open || (state.open && state.view.kind === "sheet"),
    // A way to another pin, still waiting for the map to open, is given up.
    focus: null,
    placing: null,
    notice: null,
  };
}

/** A pin chosen elsewhere than on the map, such as in the search: the map centres on it. */
export function goToPin(state: PanelState, pin: Pin, choosing: Choosing = {}): PanelState {
  const chosen = selectPin(state, pin, choosing);
  if (chosen.view.kind === "editor") return chosen;
  const focus = { point: pin.point, key: (state.focus?.key ?? 0) + 1, zoom: choosing.zoom };
  return { ...chosen, focus };
}

/**
 * A touch on the map outside any pin: the sheet gives way to the list, folded. A list or a form is left alone. The
 * notice goes, as it covers the depth at the foot of the map.
 */
export function deselectPin(state: PanelState): PanelState {
  if (state.view.kind !== "sheet") return state.notice ? { ...state, notice: null } : state;
  return { ...state, view: { kind: "list" }, open: false, notice: null };
}

// The panel folds so the whole map can be touched.
export function foldPanel(state: PanelState): PanelState {
  return { ...state, open: false };
}

/**
 * The form shows while its point follows the map: a new pin's from where the map is, a moved pin's from its own
 * point, on which the map centres.
 */
export function startPlacing(state: PanelState, purpose: "new" | "move"): PanelState {
  const started = { ...state, placing: purpose, open: true, notice: null };
  if (purpose === "new" || state.view.kind !== "editor") return started;
  const point = state.view.editor.draft.point;
  return { ...started, focus: { point, key: (state.focus?.key ?? 0) + 1 } };
}

/** « Ajouter une épingle » in a point's menu: the map centres on the point, under the mark. An open form is never replaced. */
export function startPlacingAt(state: PanelState, point: Wgs84): PanelState {
  if (state.view.kind === "editor") return { ...state, notice: "finishEditing", open: true };
  const focus = { point, key: (state.focus?.key ?? 0) + 1 };
  return { ...startPlacing(state, "new"), focus };
}

export function withEditor(state: PanelState, change: (editor: Editor) => Editor): PanelState {
  if (state.view.kind !== "editor") return state;
  return { ...state, view: { kind: "editor", editor: change(state.view.editor) } };
}

/**
 * The point under the mark: the first opens a new pin's form, on the site nearest the point; then the point and the
 * model depth follow the map, and a new pin's site too until the diver chooses one. Once the form is closed, or
 * before « Déplacer », the map moves alone.
 */
export function placed(state: PanelState, place: Place, sites: readonly Site[]): PanelState {
  const { placing } = state;
  if (placing === null) return state;
  if (state.view.kind !== "editor") {
    // Only a new pin's form opens here: a move has its form already.
    if (placing === "move") return state;
    const editor: Editor = {
      pinId: null,
      base: null,
      draft: newDraft(place, sites),
      fromSheet: false,
      ...UNTOUCHED,
    };
    return { ...state, view: { kind: "editor", editor } };
  }
  return withEditor(state, (editor) => {
    // A failure belongs to the point it was refused at; its depth arriving later is the same point.
    const still = samePoint(editor.draft.point, place.point);
    const failure = still ? editor.failure : null;
    if (placing === "move") return { ...editor, draft: movedDraft(editor.draft, place), failure };
    const depthCleared = editor.depthCleared && still;
    const suggested = depthCleared ? { ...place, depthM: undefined } : place;
    const followed = followedDraft(editor.draft, suggested, editor.siteChosen ? null : sites);
    return { ...editor, draft: followed, failure, depthCleared };
  });
}

/**
 * A position typed in the form while its point follows the map: the point takes it at once, and the site as for a
 * drag, so a save straight after has it; the map jumps there with no easing, so nothing reports a point on the way,
 * and then reads the depth. A model depth stays empty until that read: it belonged to the old point.
 */
export function pointTyped(state: PanelState, point: Wgs84, sites: readonly Site[]): PanelState {
  if (state.placing === null) return state;
  const focus = { point, key: (state.focus?.key ?? 0) + 1, instant: true };
  const moved = placed({ ...state, focus }, { point, depthM: undefined }, sites);
  return withEditor(moved, (editor) => ({ ...editor, draft: depthAwaited(editor.draft) }));
}

/** « Annuler le déplacement »: the point stops following the map and goes back to where the pin is. */
export function cancelMove(state: PanelState): PanelState {
  return withEditor({ ...state, placing: null }, (editor) =>
    editor.base ? { ...editor, draft: restoredDraft(editor.draft, editor.base) } : editor,
  );
}

export function editDraft(state: PanelState, draft: PinDraft): PanelState {
  return withEditor(state, (editor) => {
    const siteChosen = editor.siteChosen || draft.site !== editor.draft.site;
    const depthCleared =
      draft.depthText === "" && (editor.depthCleared || editor.draft.depthText !== "");
    return { ...editor, draft, failure: null, siteChosen, depthCleared };
  });
}

/** A save starts: the last failure goes, so a failure that repeats is announced afresh. The conflict stays until the outcome. */
export function saveStarted(state: PanelState): PanelState {
  return withEditor(state, (editor) => ({ ...editor, failure: null }));
}

export function saveFailed(state: PanelState, failure: WriteFailure): PanelState {
  return withEditor(state, (editor) => ({ ...editor, failure, conflict: null }));
}

/** The form gives way to the whole sheet of the pin saved, in the form's place. */
export function saved(state: PanelState, pin: Pin): PanelState {
  return selectPin({ ...state, view: { kind: "list" } }, pin, { open: true });
}

/** The map has moved to the request `served`: a later return to the map keeps the view the diver leaves. */
export function focused(state: PanelState, served: FocusRequest | null): PanelState {
  const focus = unlessServed(state.focus, served);
  return focus === state.focus ? state : { ...state, focus };
}

// "Add a pin" has taken the keyboard back: a later remount must not do it again.
export function addFocused(state: PanelState): PanelState {
  return { ...state, addFocus: 0 };
}

export function openEditor(state: PanelState, pin: Pin): PanelState {
  const editor: Editor = {
    pinId: pin.id,
    base: pin,
    draft: draftFromPin(pin),
    fromSheet: state.open,
    ...UNTOUCHED,
  };
  return { ...state, view: { kind: "editor", editor }, open: true, placing: null, notice: null };
}

/** "Move" on the sheet: the form opens with its point following the map. */
export function moveFromSheet(state: PanelState, pin: Pin): PanelState {
  return startPlacing(openEditor(state, pin), "move");
}

/** A pin that still exists gets its sheet or its short card back; a new or deleted pin goes back to the list and "Add a pin". */
export function cancelEditor(state: PanelState): PanelState {
  const editor = state.view.kind === "editor" ? state.view.editor : null;
  const base = editor?.conflict?.kind === "deleted" ? null : (editor?.base ?? null);
  if (editor && base) {
    return selectPin({ ...state, view: { kind: "list" } }, base, { open: editor.fromSheet });
  }
  return {
    ...state,
    view: { kind: "list" },
    placing: null,
    notice: null,
    addFocus: state.addFocus + 1,
  };
}

/** The list, in place of a sheet or a form: a form's point no longer follows the map. */
export function showList(state: PanelState): PanelState {
  return { ...state, view: { kind: "list" }, placing: null, notice: null };
}

export function shownPin(state: PanelState, pins: readonly Pin[]): Pin | null {
  const { view } = state;
  if (view.kind !== "sheet") return null;
  return pins.find((pin) => pin.id === view.pinId) ?? null;
}
