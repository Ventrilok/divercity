import { useEffect, useMemo, useState } from "react";
import type { Pin } from "../data/pin-row";
import { listSightings } from "../data/sightings-repository";
import { useLanguage } from "../i18n/text";
import type { PinSighting } from "../ui/pin-sighting";
import { badgeOf } from "./sighting-badge";
import type { PinsLoad } from "./usePins";

/** What each pin's card shows of its sightings. */
export function useSightings(load: PinsLoad): (pin: Pick<Pin, "id">) => PinSighting {
  const [counts, setCounts] = useState<Awaited<ReturnType<typeof listSightings>>>(null);
  const language = useLanguage();

  // Read again with every change of the pins, as a new pin has its own count.
  useEffect(() => {
    if (load.status !== "loaded") return;
    let current = true;
    void listSightings().then((counts) => {
      if (current) setCounts(counts);
    });
    return () => {
      current = false;
    };
  }, [load]);

  // Written once per reading and language: the markers ask for every badge each time they are drawn.
  const badges = useMemo(
    () => new Map([...(counts ?? [])].map(([id, sighting]) => [id, badgeOf(sighting)])),
    [counts, language],
  );
  return ({ id }) => ({ badge: badges.get(id) ?? null });
}
