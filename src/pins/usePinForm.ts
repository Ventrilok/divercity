import type { Dispatch, SetStateAction } from "react";
import { cancelEditor, editDraft, type PanelState } from "./panel-state";
import type { PinEditorProps } from "./PinEditor";

/** What the form of a new pin needs, or null when none is open. */
export function usePinForm(
  state: PanelState,
  setState: Dispatch<SetStateAction<PanelState>>,
): PinEditorProps | null {
  if (state.view.kind !== "editor") return null;
  return {
    editor: state.view.editor,
    onChange: (draft) => setState((current) => editDraft(current, draft)),
    onCancel: () => setState(cancelEditor),
  };
}
