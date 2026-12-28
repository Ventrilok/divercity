import type { Place } from "../data/places-repository";
import { dateLocale, text } from "../i18n/text";
import { formatMonth } from "../lib/format";

const LICENCE = "https://www.openstreetmap.org/copyright";

/** Under the places shown: how their distances are measured, where they come from and when; nothing without any. */
export function PlacesSource({ places }: { places: readonly Place[] }) {
  const [place] = places;
  if (!place) return null;
  return (
    <p className="site-places-source">
      {text.sites.places.source}{" "}
      <a href={LICENCE} target="_blank" rel="noopener noreferrer">
        OpenStreetMap
      </a>
      , {formatMonth(place.collectedOn, dateLocale())}.
    </p>
  );
}
