import type { Wgs84 } from "../lib/coords";
import type { DepthRead } from "../lib/depth-read";
import { depthToTenth, type PinDraft } from "./draft";
import { withEditor, type PanelState } from "./panel-state";

const withDepth = (state: PanelState, depthM: PinDraft["depthM"]): PanelState =>
  withEditor(state, (editor) => ({ ...editor, draft: { ...editor.draft, depthM } }));

const draftOf = ({ view }: PanelState) => (view.kind === "editor" ? view.editor.draft : null);

/** The depth read at `point`, dropped once the form's point is another one. */
export function depthRead(state: PanelState, point: Wgs84, depthM: DepthRead): PanelState {
  return draftOf(state)?.point === point ? withDepth(state, depthToTenth(depthM)) : state;
}

/** The depth could not be read in time: the pin can be saved without the map's, unless it still comes. */
export function depthGivenUp(state: PanelState): PanelState {
  return draftOf(state)?.depthM === undefined ? withDepth(state, "failed") : state;
}

/** « Réessayer »: the depth is being read again. */
export function depthAsked(state: PanelState): PanelState {
  return withDepth(state, undefined);
}

/** « Enregistrer »: the save itself waits for the depth. */
export function askSave(state: PanelState): PanelState {
  return withEditor(state, (editor) => ({ ...editor, saveAsked: true }));
}
