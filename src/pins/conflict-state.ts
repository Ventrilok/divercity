import type { Pin } from "../data/pin-row";
import { changedFields } from "./changed-fields";
import { saveFailed, withEditor, type PanelState } from "./panel-state";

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
