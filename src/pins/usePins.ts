import { useCallback, useEffect, useState } from "react";
import type { Pin } from "../data/pin-row";
import { listPins } from "../data/pins-repository";

export type PinsLoad =
  { status: "loading" } | { status: "failed" } | { status: "loaded"; pins: Pin[] };

function toLoad(pins: Pin[] | null): PinsLoad {
  return pins ? { status: "loaded", pins } : { status: "failed" };
}

export function usePins(siteId: string): {
  load: PinsLoad;
  /** Loads the pins again; resolves to what it loaded, or null when the database cannot be read. */
  reload: () => Promise<Pin[] | null>;
} {
  const [load, setLoad] = useState<PinsLoad>({ status: "loading" });

  useEffect(() => {
    let current = true;
    void listPins(siteId).then((pins) => {
      if (current) setLoad(toLoad(pins));
    });
    return () => {
      current = false;
    };
  }, [siteId]);

  const reload = useCallback(async () => {
    const pins = await listPins(siteId);
    setLoad(toLoad(pins));
    return pins;
  }, [siteId]);
  return { load, reload };
}
