import { useCallback, useEffect, useState } from "react";
import type { Pin } from "../data/pin-row";
import { listMyDeletedPins, listPins } from "../data/pins-repository";

export type PinsLoad =
  { status: "loading" } | { status: "failed" } | { status: "loaded"; pins: Pin[] };

const NONE: Pin[] = [];

function toLoad(pins: Pin[] | null): PinsLoad {
  return pins ? { status: "loaded", pins } : { status: "failed" };
}

/** Every pin, and the ones the signed-in diver deleted (none for a visitor or an unread session). */
export function usePins(userId: string | null | undefined): {
  load: PinsLoad;
  deleted: readonly Pin[];
  /** Loads both lists again; resolves to the live pins, or null when the database cannot be read. */
  reload: () => Promise<Pin[] | null>;
} {
  const [load, setLoad] = useState<PinsLoad>({ status: "loading" });
  const [deleted, setDeleted] = useState<Pin[]>(NONE);

  useEffect(() => {
    let current = true;
    void listPins().then((pins) => {
      if (current) setLoad(toLoad(pins));
    });
    return () => {
      current = false;
    };
  }, []);

  useEffect(() => {
    if (!userId) return;
    let current = true;
    void listMyDeletedPins(userId).then((pins) => {
      if (current && pins) setDeleted(pins);
    });
    return () => {
      current = false;
    };
  }, [userId]);

  const reload = useCallback(async () => {
    const [pins, mine] = await Promise.all([listPins(), userId ? listMyDeletedPins(userId) : null]);
    setLoad(toLoad(pins));
    if (mine) setDeleted(mine);
    return pins;
  }, [userId]);
  return { load, deleted: userId ? deleted : NONE, reload };
}
