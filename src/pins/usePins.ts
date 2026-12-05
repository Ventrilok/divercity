import { useCallback, useEffect, useState } from "react";
import type { Pin } from "../data/pin-row";
import { listMyDeletedPins, listPins } from "../data/pins-repository";

export type PinsLoad =
  { status: "loading" } | { status: "failed" } | { status: "loaded"; pins: Pin[] };

const NONE: Pin[] = [];

function toLoad(pins: Pin[] | null): PinsLoad {
  return pins ? { status: "loaded", pins } : { status: "failed" };
}

/** The pins of the site, and the ones the signed-in diver deleted (none for a visitor or an unread session). */
export function usePins(
  siteId: string,
  userId: string | null | undefined,
): {
  load: PinsLoad;
  deleted: readonly Pin[];
  /** Loads both lists again; resolves to the live pins, or null when the database cannot be read. */
  reload: () => Promise<Pin[] | null>;
} {
  const [load, setLoad] = useState<PinsLoad>({ status: "loading" });
  const [deleted, setDeleted] = useState<Pin[]>(NONE);

  useEffect(() => {
    let current = true;
    void listPins(siteId).then((pins) => {
      if (current) setLoad(toLoad(pins));
    });
    return () => {
      current = false;
    };
  }, [siteId]);

  useEffect(() => {
    if (!userId) return;
    let current = true;
    void listMyDeletedPins(siteId, userId).then((pins) => {
      if (current && pins) setDeleted(pins);
    });
    return () => {
      current = false;
    };
  }, [siteId, userId]);

  const reload = useCallback(async () => {
    const [pins, mine] = await Promise.all([
      listPins(siteId),
      userId ? listMyDeletedPins(siteId, userId) : null,
    ]);
    setLoad(toLoad(pins));
    if (mine) setDeleted(mine);
    return pins;
  }, [siteId, userId]);
  return { load, deleted: userId ? deleted : NONE, reload };
}
