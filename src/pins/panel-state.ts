import type { Pin } from "../data/pin-row";
import type { WriteFailure } from "../data/write-result";
import type { Wgs84 } from "../lib/coords";
import { changedFields, type PinField } from "./changed-fields";
import { draftFromPin, movedDraft, newDraft, type PinDraft, type Place } from "./draft";

/** A request to centre the map on a point; a new key makes a repeated point count as a new request. */
export type FocusRequest = { point: Wgs84; key: number };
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
};
export type PanelView =
  | { kind: "list" }
  | { kind: "sheet"; pinId: string; confirmingDelete: boolean }
  | { kind: "editor"; editor: Editor };
/** What the panel tells the diver, above whichever view is open. */
export type Notice =
  "finishEditing" | "removed" | "changed" | "limited" | "signed-out" | "failed" | "missing";
export type PanelState = {
  view: PanelView;
  open: boolean;
  focus: FocusRequest | null;
  lastPinId: string | null;
  /** A pending request to focus "Add a pin" (0 when none): after leaving placement or a form, focus returns there. */
  addFocus: number;
  /** Same for the "Move" button of the form, after a move is placed or cancelled. */
  moveFocus: number;
  placing: "new" | "move" | null;
  /** Whether cancelling the placement shows the panel again: a press from a folded list must not unfold it. */
  reopen: boolean;
  notice: Notice | null;
};

export const INITIAL_PANEL: PanelState = {
  view: { kind: "list" },
  open: false,
  focus: null,
  lastPinId: null,
  addFocus: 0,
  moveFocus: 0,
  placing: null,
  reopen: true,
  notice: null,
};

export function togglePanel(state: PanelState): PanelState {
  return { ...state, open: !state.open };
}

/** A form in progress is never replaced: the diver is asked to finish it first. */
export function askToFinishEditing(state: PanelState): PanelState {
  // Folded, the panel would hide the request; during a move it stays folded so the map stays whole.
  return { ...state, notice: "finishEditing", open: state.open || state.placing === null };
}

/** Unfolded on a sheet, the panel shows the new one; otherwise it folds, and on a phone the map shows its card. */
export function selectPin(state: PanelState, pin: Pin): PanelState {
  // A form in progress is never replaced by a sheet.
  if (state.view.kind === "editor") return askToFinishEditing(state);
  return {
    ...state,
    view: { kind: "sheet", pinId: pin.id, confirmingDelete: false },
    open: state.open && state.view.kind === "sheet",
    focus: { point: pin.point, key: (state.focus?.key ?? 0) + 1 },
    lastPinId: pin.id,
    placing: null,
    notice: null,
  };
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

/** A move starts with the map centred on the pin's draft point, so the fixed pin sits on it; a new pin starts where the map is. */
export function startPlacing(state: PanelState, purpose: "new" | "move"): PanelState {
  const started = { ...state, placing: purpose, open: false, reopen: true, notice: null };
  if (purpose === "new" || state.view.kind !== "editor") return started;
  const point = state.view.editor.draft.point;
  return { ...started, focus: { point, key: (state.focus?.key ?? 0) + 1 } };
}

/** « Ajouter une épingle » in a point's menu: the map centres on the point so the fixed pin sits on it. An open form is never replaced. */
export function startPlacingAt(state: PanelState, point: Wgs84): PanelState {
  if (state.view.kind === "editor") return { ...state, notice: "finishEditing", open: true };
  const focus = { point, key: (state.focus?.key ?? 0) + 1 };
  return { ...startPlacing(state, "new"), focus, reopen: state.open };
}

// The placement ends and the screen is as it was; the keyboard goes back to the control that started it, if shown.
export function cancelPlacing(state: PanelState): PanelState {
  const ended = { ...state, placing: null, open: state.reopen };
  if (!state.reopen) return ended;
  if (state.placing === "move") return { ...ended, moveFocus: state.moveFocus + 1 };
  return { ...ended, addFocus: state.addFocus + 1 };
}

function withEditor(state: PanelState, change: (editor: Editor) => Editor): PanelState {
  if (state.view.kind !== "editor") return state;
  return { ...state, view: { kind: "editor", editor: change(state.view.editor) } };
}

export function placed(state: PanelState, place: Place): PanelState {
  if (state.placing === "move") {
    const moved = withEditor(state, (editor) => ({
      ...editor,
      draft: movedDraft(editor.draft, place),
      failure: null,
    }));
    return { ...moved, placing: null, open: true, moveFocus: state.moveFocus + 1 };
  }
  const editor: Editor = {
    pinId: null,
    base: null,
    draft: newDraft(place),
    failure: null,
    conflict: null,
  };
  return { ...state, view: { kind: "editor", editor }, placing: null, open: true, notice: null };
}

export function editDraft(state: PanelState, draft: PinDraft): PanelState {
  return withEditor(state, (editor) => ({ ...editor, draft, failure: null }));
}

/** A save starts: the last failure goes, so a failure that repeats is announced afresh. The conflict stays until the outcome. */
export function saveStarted(state: PanelState): PanelState {
  return withEditor(state, (editor) => ({ ...editor, failure: null }));
}

export function saveFailed(state: PanelState, failure: WriteFailure): PanelState {
  return withEditor(state, (editor) => ({ ...editor, failure, conflict: null }));
}

/** The pin changed or vanished under the form: the base becomes what is stored now, the draft stays. */
export function conflicted(state: PanelState, fresh: Pin | null): PanelState {
  return withEditor(state, (editor) => {
    if (!fresh) return { ...editor, failure: null, conflict: { kind: "deleted" } };
    const fields = editor.base ? changedFields(editor.base, fresh) : [];
    return { ...editor, base: fresh, failure: null, conflict: { kind: "changed", fields } };
  });
}

/** What the reload after a refused save says: a failed reload says nothing about the pin, so it is no deletion. */
export function conflictReloaded(state: PanelState, pins: Pin[] | null): PanelState {
  if (!pins) return saveFailed(state, "failed");
  const pinId = state.view.kind === "editor" ? state.view.editor.pinId : null;
  return conflicted(state, pins.find((pin) => pin.id === pinId) ?? null);
}

/** The form gives way to the sheet of the new pin, as if the diver had chosen it, in the form's place. */
export function saved(state: PanelState, pin: Pin): PanelState {
  return { ...selectPin({ ...state, view: { kind: "list" } }, pin), open: state.open };
}

/** The map has moved to the focus request: a later return to the map keeps the view the diver leaves. */
export function focused(state: PanelState): PanelState {
  return state.focus ? { ...state, focus: null } : state;
}

// "Add a pin" has taken the keyboard back: a later remount must not do it again.
export function addFocused(state: PanelState): PanelState {
  return { ...state, addFocus: 0 };
}

// "Move" has taken the keyboard back: a later remount must not do it again.
export function moveFocused(state: PanelState): PanelState {
  return { ...state, moveFocus: 0 };
}

export function openEditor(state: PanelState, pin: Pin): PanelState {
  const editor: Editor = {
    pinId: pin.id,
    base: pin,
    draft: draftFromPin(pin),
    failure: null,
    conflict: null,
  };
  return { ...state, view: { kind: "editor", editor }, open: true, placing: null, notice: null };
}

/** "Move" on the sheet: the form opens behind the placement, so cancelling it returns to the form. */
export function moveFromSheet(state: PanelState, pin: Pin): PanelState {
  return startPlacing(openEditor(state, pin), "move");
}

/** A pin that still exists gets its sheet back; a new or deleted pin goes back to the list and "Add a pin". */
export function cancelEditor(state: PanelState): PanelState {
  const editor = state.view.kind === "editor" ? state.view.editor : null;
  const base = editor?.conflict?.kind === "deleted" ? null : (editor?.base ?? null);
  if (base) return { ...selectPin({ ...state, view: { kind: "list" } }, base), open: state.open };
  return {
    ...state,
    view: { kind: "list" },
    placing: null,
    notice: null,
    addFocus: state.addFocus + 1,
  };
}

// The list has put the keyboard back on the pin the diver left: later remounts must not do it again.
export function forgetLastPin(state: PanelState): PanelState {
  return { ...state, lastPinId: null };
}

export function showList(state: PanelState): PanelState {
  return { ...state, view: { kind: "list" }, notice: null };
}

export function shownPin(state: PanelState, pins: readonly Pin[]): Pin | null {
  const { view } = state;
  if (view.kind !== "sheet") return null;
  return pins.find((pin) => pin.id === view.pinId) ?? null;
}
