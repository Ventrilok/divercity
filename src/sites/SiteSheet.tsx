import { useEffect, useRef, type ReactNode } from "react";
import type { Lake } from "../data/lake-row";
import type { Site } from "../data/site-row";
import type { Failure } from "../data/write-result";
import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";
import { NoteSection } from "../ui/NoteSection";
import { SheetActions, type RemoveControl } from "../ui/SheetActions";
import { SheetHead } from "../ui/SheetHead";
import { siteActionsOf } from "./site-actions";
import { SiteAccess } from "./SiteAccess";
import { SiteDive } from "./SiteDive";
import { SiteEmergency } from "./SiteEmergency";
import { SiteFoot } from "./SiteFoot";
import { SiteTiles } from "./SiteTiles";
import { useNearbyPlaces } from "./useNearbyPlaces";
import "../ui/sheet.css";
import "../ui/sheet-info.css";
import "../ui/sheet-cards.css";
import "./site-sheet.css";

/** What a signed-in diver does from a site's sheet. « Déplacer » opens its form with its entry following the map. */
export type SiteSheetActions = { onEdit: () => void; onMove: () => void; remove: RemoveControl };

export type SiteSheetProps = {
  site: Site;
  /** The site's water body, once the list is read; `null` too while nobody has said which. */
  lake: Lake | null;
  /** The deepest of the site's live pins that have a depth. */
  deepest: { depthM: number | null } | null;
  /** The site's live pins. */
  pinCount: number;
  /** The number of pins as a link to them, on the pins page; `null` without any. */
  pinsLink: ReactNode;
  /** `null` for a visitor, and while the session is unknown. */
  actions: SiteSheetActions | null;
  /** A visitor is invited to sign in; not while the session is unknown. */
  invite: boolean;
  /** Why the last deletion was refused, such as pins still on the site. */
  failure: Failure | null;
  onClose: () => void;
};

/**
 * A site's sheet, laid out as a pin's: what it is, its actions, its text, its key facts, how to get there and dive, the
 * emergency numbers, its last change.
 */
export function SiteSheet(props: SiteSheetProps) {
  const { site, lake } = props;
  const nearby = useNearbyPlaces(site.id);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus();
  }, [site.id]);

  return (
    <article className="pin-sheet site-sheet">
      <SheetHead
        kind={
          <>
            <span className="pin-badge">
              <Icon name="lake" />
            </span>
            {[text.sites.kind, lake?.name].filter(Boolean).join(", ")}
          </>
        }
        name={site.name}
        titleRef={title}
        onClose={props.onClose}
      />
      <SheetActions
        actions={siteActionsOf(props)}
        remove={null}
        question={text.sites.confirmRemove}
      />
      <NoteSection title={text.sites.description} text={site.description} />
      <SiteTiles {...props} />
      <SiteAccess site={site} lake={lake} places={nearby.places} />
      <SiteDive site={site} />
      <SiteEmergency point={site.entry} nearby={nearby} />
      <SiteFoot {...props} />
      {props.invite && <p className="pin-invite">{text.pins.signInToEdit}</p>}
    </article>
  );
}
