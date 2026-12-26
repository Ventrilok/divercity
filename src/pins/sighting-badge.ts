import type { Sighting } from "../data/sightings-repository";
import { dateLocale, text } from "../i18n/text";
import { formatDay, zurichDay } from "../lib/format";
import type { DepthBadge } from "../ui/CardDepth";

/** More than a year ago, in Zurich days: one year to the day is not. */
function isOld(instant: string, today: Date): boolean {
  const [year, ...monthDay] = zurichDay(new Date(instant)).split("-");
  // Compared as text, so a 29 February needs no such day a year later.
  return [Number(year) + 1, ...monthDay].join("-") < zurichDay(today);
}

/** What a pin's card says of its sightings: when last and by how many divers, or since when nobody saw it. */
export function badgeOf(
  { divers, lastSeenAt, since }: Sighting,
  today: Date = new Date(),
): DepthBadge {
  const day = (instant: string) => formatDay(instant, dateLocale(), "short");
  const words = text.sightings;
  const old = isOld(lastSeenAt ?? since, today);
  if (lastSeenAt === null) {
    return { seen: false, old, lines: [words.never, words.since(day(since))], value: words.never };
  }
  const value = day(lastSeenAt);
  return { seen: true, old, lines: [words.seen(value), words.byDivers(divers)], value };
}
