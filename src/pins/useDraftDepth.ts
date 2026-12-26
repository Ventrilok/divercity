import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import type { Wgs84 } from "../lib/coords";
import type { DepthRead } from "../lib/depth-read";
import type { Editor, PanelState } from "./panel-state";
import { depthAsked, depthRead } from "./save-state";

/** How the form reads the map's depth: only once the list of lakes is `loaded`. */
export type DepthSource = {
  status: "loading" | "failed" | "loaded";
  read: (point: Wgs84) => Promise<DepthRead>;
  /** Forgets what failed, and asks for the list of lakes again if it is missing. */
  retry: () => void;
};

/**
 * Reads the depth of the form's point while the form lacks it, and again once the list of lakes arrives. Gives
 * « Réessayer ».
 */
export function useDraftDepth(
  editor: Editor | null,
  { status, read, retry }: DepthSource,
  setState: Dispatch<SetStateAction<PanelState>>,
): () => void {
  const [attempt, setAttempt] = useState(0);
  const point = editor?.draft.point;
  const depthM = editor?.draft.depthM;
  // Given up or failed, it is still wanted: the read goes on, and its late answer replaces « Profondeur non lue ».
  const wanted = depthM === undefined || depthM === "failed";
  useEffect(() => {
    if (!point || !wanted || status === "loading") return;
    const report = (found: DepthRead) => setState((current) => depthRead(current, point, found));
    if (status === "failed") return report("failed");
    let live = true;
    void read(point).then((found) => live && report(found));
    return () => {
      live = false;
    };
  }, [point, wanted, status, attempt, read, setState]);
  return () => {
    setState(depthAsked);
    retry();
    setAttempt((last) => last + 1);
  };
}
