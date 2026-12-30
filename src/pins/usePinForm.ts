import { useState, type Dispatch, type SetStateAction } from "react";
import type { Pin, PinFields } from "../data/pin-row";
import { createPin, updatePin } from "../data/pins-repository";
import type { Site } from "../data/site-row";
import type { NamedLake } from "../lib/lake-tiles";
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
import { askSave, depthGivenUp } from "./save-state";
import { useDraftDepth, type DepthSource } from "./useDraftDepth";
import { useLeaveWarning } from "./useLeaveWarning";
import { useSaveOnceRead } from "./useSaveOnceRead";

/** Every live site, and how to read them again once the pin's site turns out deleted. */
export type FormSites = { sites: readonly Site[]; reload: () => Promise<Site[] | null> };
/** What the form reads besides the pins. */
export type FormSources = {
  sites: FormSites;
  /** Every water body, once read. */
  lakes: { lakes: readonly NamedLake[] };
  depths: DepthSource;
};
/** How to read the pins again, and to show a pin just written before they are. */
export type FormPins = { reload: () => Promise<Pin[] | null>; put: (pin: Pin) => void };

type SetPanel = Dispatch<SetStateAction<PanelState>>;

const positionOf = (
  { placing }: PanelState,
  base: Pin | null,
  setState: SetPanel,
  { sites }: FormSites,
): PinEditorProps["position"] => ({
  following: placing !== null,
  move: base && {
    onStart: () => setState((current) => startPlacing(current, "move")),
    onCancel: () => setState(cancelMove),
  },
  onPoint: (point) => setState((current) => pointTyped(current, point, sites)),
});

/** What the form of a pin needs, or null when none is open. `saving` lasts through the request. */
export function usePinForm(
  state: PanelState,
  pins: FormPins,
  setState: SetPanel,
  { sites, lakes, depths }: FormSources,
): PinEditorProps | null {
  const [saving, setSaving] = useState(false);
  const editor = state.view.kind === "editor" ? state.view.editor : null;
  // Not while saving: the save ends on the pin's sheet, with nothing left to lose.
  useLeaveWarning(editor !== null && !saving && formEdited(editor));
  useSaveOnceRead(
    editor,
    () => void save(),
    () => setState(depthGivenUp),
  );
  const onRetryDepth = useDraftDepth(editor, depths, setState);
  if (!editor) return null;

  async function save() {
    setState(saveStarted);
    const fields = editor && fieldsFromDraft(editor.draft, editor.base);
    if (!fields) return;
    setSaving(true);
    await writePin(editor.base, fields);
    setSaving(false);
  }

  async function writePin(base: Pin | null, fields: PinFields) {
    const result = base ? await updatePin(base, fields) : await createPin(fields);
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
    lakes: lakes.lakes,
    saving,
    position: positionOf(state, editor.base, setState, sites),
    onChange: (change) => setState((current) => editDraft(current, change)),
    onRetryDepth,
    onSave: () => setState(askSave),
    onCancel: () => setState(cancelEditor),
  };
}
