import type { Sighting } from "../data/sightings-repository";
import { dateLocale, text } from "../i18n/text";
import { formatDay } from "../lib/format";
import type { DepthBadge } from "../ui/CardDepth";

/** What a pin's card says of its sightings: when last and by how many divers, or since when nobody saw it. */
export function badgeOf({ divers, lastSeenAt, since }: Sighting): DepthBadge {
  const day = (instant: string) => formatDay(instant, dateLocale(), "short");
  const words = text.sightings;
  return lastSeenAt === null
    ? { seen: false, lines: [words.never, words.since(day(since))] }
    : { seen: true, lines: [words.seen(day(lastSeenAt)), words.byDivers(divers)] };
}
