import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import type { Pin } from "../data/pin-row";
import {
  confirmSighting,
  listMySightings,
  listSightings,
  withdrawSighting,
} from "../data/sightings-repository";
import { useLanguage } from "../i18n/text";
import type { PinSighting } from "../ui/pin-sighting";
import { writeStarted } from "./deletion-state";
import type { PanelState } from "./panel-state";
import { badgeOf } from "./sighting-badge";
import { sightingRefused, stillCounts } from "./sighting-state";
import type { usePins } from "./usePins";

type Read = {
  /** Whose own sightings `mine` holds. */
  userId: string | null;
  counts: Awaited<ReturnType<typeof listSightings>>;
  mine: Awaited<ReturnType<typeof listMySightings>>;
};

export type SightingOf = (pin: Pick<Pin, "id" | "createdBy">) => PinSighting;

const UNREAD: Read = { userId: null, counts: null, mine: null };

/**
 * What each pin's card shows of its sightings, and « Je l'ai vue » for a signed-in diver on a pin of somebody else: a
 * second press takes their sighting back.
 */
export function useSightings(
  userId: string | null | undefined,
  { load, reload }: Pick<ReturnType<typeof usePins>, "load" | "reload">,
  setState: Dispatch<SetStateAction<PanelState>>,
): SightingOf {
  const [{ counts, mine, ...read }, setRead] = useState(UNREAD);
  const [written, setWritten] = useState(0);
  const language = useLanguage();

  // Read again with every change of the pins, as a new pin has its own count, and after each sighting made or
  // withdrawn.
  useEffect(() => {
    if (userId === undefined || load.status !== "loaded") return;
    let current = true;
    void Promise.all([listSightings(), userId ? listMySightings() : null]).then(
      ([counts, mine]) => {
        if (current) setRead({ userId, counts, mine });
      },
    );
    return () => {
      current = false;
    };
  }, [userId, load, written]);

  // Written once per reading and language: the markers ask for every badge each time they are drawn.
  const badges = useMemo(
    () => new Map([...(counts ?? [])].map(([id, sighting]) => [id, badgeOf(sighting)])),
    [counts, language],
  );

  async function write(pinId: string, send: typeof confirmSighting) {
    setState(writeStarted);
    const { status } = await send(pinId);
    if (status === "saved") {
      setWritten((count) => count + 1);
      return;
    }
    const pins = status === "in-use" ? await reload() : null;
    setState((current) => sightingRefused(current, status, pins));
  }

  function mineAt(id: string) {
    const seenAt = read.userId === userId ? mine?.get(id) : undefined;
    return seenAt && stillCounts(seenAt, counts?.get(id)) ? seenAt : null;
  }

  return ({ id, createdBy }) => {
    const seenAt = mineAt(id);
    const send = seenAt === null ? confirmSighting : withdrawSighting;
    return {
      badge: badges.get(id) ?? null,
      lastSeenAt: counts?.get(id)?.lastSeenAt ?? null,
      mineAt: seenAt,
      onToggle: userId && createdBy !== userId ? () => void write(id, send) : null,
    };
  };
}
