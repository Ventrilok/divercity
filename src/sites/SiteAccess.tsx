import type { Lake } from "../data/lake-row";
import type { Place } from "../data/places-repository";
import type { Site } from "../data/site-row";
import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";
import { PositionRow } from "../ui/PositionRow";
import { SheetSection } from "../ui/SheetSection";
import { PlaceRow } from "./PlaceRow";
import { PlacesSource } from "./PlacesSource";
import { SiteFactRow } from "./SiteFactRow";

/** The site's water body: its kind says nothing more for a lake, only for a river or a pond. */
function LakeRow({ lake: { name, kind, tilesUrl } }: { lake: Lake }) {
  return (
    <li className="sheet-info-row">
      <Icon name="lake" />
      <span className="sheet-info-text">
        {kind === "lake" ? name : `${name} · ${text.sites.lakeKind[kind]}`}{" "}
        {tilesUrl === null && <span className="sheet-info-detail">{text.sites.noDepthMap}</span>}
      </span>
    </li>
  );
}

type Props = {
  site: Site;
  lake: Lake | null;
  /** The nearest of each kind; the defibrillator shows with the emergency numbers instead. */
  places: readonly Place[];
};

/** « Y aller »: the site's water and position, how to get there, then the useful places around it. */
export function SiteAccess({ site, lake, places }: Props) {
  const { accessNote } = site.facts;
  const nearest = (kind: Place["kind"]) => places.find((place) => place.kind === kind);
  const parking = nearest("parking");
  const others = [nearest("stop"), nearest("toilets")].filter((place) => place !== undefined);
  return (
    <>
      <SheetSection title={text.sites.gettingThere}>
        <ul className="sheet-info">
          {lake && <LakeRow lake={lake} />}
          <PositionRow point={site.entry} />
          {parking && <PlaceRow place={parking} note={accessNote} />}
          {!parking && accessNote.trim() !== "" && (
            <SiteFactRow icon="parking" label={text.sites.facts.accessNote} note={accessNote} />
          )}
          {others.map((place) => (
            <PlaceRow key={place.kind} place={place} />
          ))}
        </ul>
      </SheetSection>
      <PlacesSource places={parking ? [parking, ...others] : others} />
    </>
  );
}
