import { withEditor, type PanelState } from "./panel-state";

/** The depth could not be read in time: the pin has none, unless it still comes. */
export function depthGivenUp(state: PanelState): PanelState {
  return withEditor(state, (editor) =>
    editor.draft.depthM === undefined
      ? { ...editor, draft: { ...editor.draft, depthM: null } }
      : editor,
  );
}

/** « Enregistrer »: the save itself waits for the depth. */
export function askSave(state: PanelState): PanelState {
  return withEditor(state, (editor) => ({ ...editor, saveAsked: true }));
}
