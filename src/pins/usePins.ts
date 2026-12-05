import { useCallback, useEffect, useState } from "react";
import type { Pin } from "../data/pin-row";
import { listPins } from "../data/pins-repository";

export type PinsLoad =
  { status: "loading" } | { status: "failed" } | { status: "loaded"; pins: Pin[] };

export function usePins(siteId: string): { load: PinsLoad; reload: () => void } {
  const [load, setLoad] = useState<PinsLoad>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    void listPins(siteId).then((pins) => {
      if (current) setLoad(pins ? { status: "loaded", pins } : { status: "failed" });
    });
    return () => {
      current = false;
    };
  }, [siteId, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { load, reload };
}
