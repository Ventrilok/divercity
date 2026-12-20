import { useState, type Dispatch, type SetStateAction } from "react";
import type { Pin, PinFields } from "../data/pin-row";
import { createPin, updatePin } from "../data/pins-repository";
import type { Site } from "../data/site-row";
import { conflictReloaded } from "./conflict-state";
import { fieldsFromDraft } from "./draft";
import { formEdited } from "./form-edited";
import {
  cancelEditor,
  cancelMove,
  editDraft,
  pointTyped,
  leaveForm,
  saveFailed,
  saveStarted,
  startPlacing,
  type PanelState,
} from "./panel-state";
import type { PinEditorProps } from "./PinEditor";
import { useLeaveWarning } from "./useLeaveWarning";

/** Every live site, and how to read them again once the pin's site turns out deleted. */
export type FormSites = { sites: readonly Site[]; reload: () => Promise<Site[] | null> };
/** How to read the pins again, and to show a pin just written before they are. */
export type FormPins = { reload: () => Promise<Pin[] | null>; put: (pin: Pin) => void };

type SetPanel = Dispatch<SetStateAction<PanelState>>;

/** What the form of a pin needs, or null when none is open. `saving` lasts through the request. */
export function usePinForm(
  state: PanelState,
  pins: FormPins,
  setState: SetPanel,
  sites: FormSites,
): PinEditorProps | null {
  const [saving, setSaving] = useState(false);
  // Not while saving: the save ends on the pin's sheet, with nothing left to lose.
  useLeaveWarning(state.view.kind === "editor" && !saving && formEdited(state.view.editor));
  if (state.view.kind !== "editor") return null;
  const { editor } = state.view;

  async function save() {
    const fields = fieldsFromDraft(editor.draft);
    if (!fields) return;
    setSaving(true);
    setState(saveStarted);
    await writePin(fields);
    setSaving(false);
  }

  async function writePin(fields: PinFields) {
    const result = editor.base ? await updatePin(editor.base, fields) : await createPin(fields);
    if (result.status === "conflict") {
      const reloaded = await pins.reload();
      setState((current) => conflictReloaded(current, reloaded));
    } else if (result.status !== "saved") {
      // The pin's site was deleted, or its entry moved beyond 1 km, meanwhile: read the sites, so the form stops
      // offering it.
      if (result.status === "in-use" || result.status === "refused") void sites.reload();
      setState((current) => saveFailed(current, result.status));
    } else {
      // The written pin shows at once: a reload that fails must not make the save look lost.
      pins.put(result.row);
      setState((current) => leaveForm(current, result.row));
      void pins.reload();
    }
  }

  return {
    editor,
    sites: sites.sites,
    saving,
    position: {
      following: state.placing !== null,
      move: editor.base && {
        onStart: () => setState((current) => startPlacing(current, "move")),
        onCancel: () => setState(cancelMove),
      },
      onPoint: (point) => setState((current) => pointTyped(current, point, sites.sites)),
    },
    onChange: (draft) => setState((current) => editDraft(current, draft)),
    onSave: () => void save(),
    onCancel: () => setState(cancelEditor),
  };
}
