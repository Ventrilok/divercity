import { useState, type Dispatch, type SetStateAction } from "react";
import type { Pin } from "../data/pin-row";
import { createPin, updatePin } from "../data/pins-repository";
import { fieldsFromDraft } from "./draft";
import {
  cancelEditor,
  conflicted,
  editDraft,
  moveFocused,
  saved,
  saveFailed,
  showList,
  startPlacing,
  type PanelState,
} from "./panel-state";
import type { PinEditorProps } from "./PinEditor";

/** What the form of a pin needs, or null when none is open. `saving` lasts through the request and the reload. */
export function usePinForm(
  siteId: string,
  state: PanelState,
  reload: () => Promise<Pin[] | null>,
  setState: Dispatch<SetStateAction<PanelState>>,
): PinEditorProps | null {
  const [saving, setSaving] = useState(false);
  if (state.view.kind !== "editor") return null;
  const { editor } = state.view;

  async function save() {
    const fields = fieldsFromDraft(editor.draft);
    if (!fields) return;
    setSaving(true);
    const result = editor.base
      ? await updatePin(editor.base, fields)
      : await createPin(siteId, fields);
    if (result.status === "conflict") {
      // Whether the pin changed or vanished is only known from a fresh read; a failed read says nothing.
      const pins = await reload();
      const fresh = pins?.find((candidate) => candidate.id === editor.pinId) ?? null;
      setState((current) => (pins ? conflicted(current, fresh) : saveFailed(current, "failed")));
    } else if (result.status !== "saved") {
      setState((current) => saveFailed(current, result.status));
    } else {
      const pin = (await reload())?.find((candidate) => candidate.id === result.id);
      // A pin missing from the reload (hidden since, or unreadable) leaves the diver on the list.
      setState((current) => (pin ? saved(current, pin) : showList(current)));
    }
    setSaving(false);
  }

  return {
    editor,
    saving,
    move: {
      focusKey: state.moveFocus,
      onStart: () => setState((current) => startPlacing(current, "move")),
      onFocused: () => setState(moveFocused),
    },
    onChange: (draft) => setState((current) => editDraft(current, draft)),
    onSave: () => void save(),
    onCancel: () => setState(cancelEditor),
  };
}
