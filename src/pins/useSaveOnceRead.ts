import { useEffect, useEffectEvent } from "react";
import type { Editor } from "./panel-state";

// A read has no end of its own while the map has not loaded, or on a connection that hangs.
const DEPTH_WAIT_MS = 10_000;

/** Runs the save the diver asked for once the depth of the form's point is read, or given up at that point. */
export function useSaveOnceRead(editor: Editor | null, save: () => void, giveUp: () => void): void {
  const point = editor?.draft.point;
  const reading = editor !== null && editor.draft.depthM === undefined;
  const onGiveUp = useEffectEvent(giveUp);
  useEffect(() => {
    if (!reading) return;
    const timer = setTimeout(() => onGiveUp(), DEPTH_WAIT_MS);
    return () => clearTimeout(timer);
  }, [reading, point]);

  const due = editor !== null && editor.saveAsked && !reading;
  const onDue = useEffectEvent(save);
  useEffect(() => {
    if (due) onDue();
  }, [due]);
}
