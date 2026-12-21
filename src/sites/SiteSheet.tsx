import { useEffect, useRef, type ReactNode } from "react";
import type { Site } from "../data/site-row";
import type { Failure } from "../data/write-result";
import { dateLocale, text } from "../i18n/text";
import { formatDay } from "../lib/format";
import { depthText } from "../ui/depth-text";
import { PositionFact } from "../ui/PositionFact";
import type { RemoveControl } from "../ui/SheetActions";
import { SheetHead } from "../ui/SheetHead";
import { SiteActions } from "./SiteActions";
import "../ui/sheet.css";
import "./site-sheet.css";

/** A depth as a pin carries it: a depth read from the map is an estimate. */
export type DepthReading = { depthM: number | null; depthSource: string | null };

/** What a signed-in diver does from a site's sheet. « Déplacer » opens its form with its entry following the map. */
export type SiteSheetActions = { onEdit: () => void; onMove: () => void; remove: RemoveControl };

export type SiteSheetProps = {
  site: Site;
  /** The name of the site's lake, once the lakes are read. */
  lakeName: string | null;
  /** The deepest of the site's live pins that have a depth. */
  deepest: DepthReading | null;
  /** The site's live pins. */
  pinCount: number;
  /** The link to the site's pins, on the pins page; `null` without any. */
  pinsLink: ReactNode;
  /** `null` for a visitor, and while the session is unknown. */
  actions: SiteSheetActions | null;
  /** A visitor is invited to sign in; not while the session is unknown. */
  invite: boolean;
  /** Why the last deletion was refused, such as pins still on the site. */
  failure: Failure | null;
  onClose: () => void;
};

/** A site's sheet, laid out as a pin's: what it is, its lake, its deepest pin, its entry, its actions, its pins and its text. */
export function SiteSheet(props: SiteSheetProps) {
  const { site, deepest } = props;
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus();
  }, [site.id]);

  return (
    <article className="pin-sheet site-sheet">
      <SheetHead
        kind={text.sites.kind}
        name={site.name}
        place={props.lakeName}
        titleRef={title}
        onClose={props.onClose}
      />
      <div className="pin-facts">
        <div className="pin-fact">
          <span className="pin-label">{text.sites.maxDepthLabel}</span>
          <span
            className={deepest ? "pin-fact-depth number" : "pin-fact-none"}
            data-source={deepest?.depthSource ?? undefined}
          >
            {deepest ? depthText(deepest) : text.sites.noDepth}
          </span>
        </div>
        <PositionFact point={site.entry} />
      </div>
      <SiteActions {...props} />
      {props.invite && <p className="pin-invite">{text.pins.signInToEdit}</p>}
      <p className="site-sheet-pins">{props.pinsLink ?? text.sites.pinCount(props.pinCount)}</p>
      {site.description !== "" && <p className="pin-note">{site.description}</p>}
      <p className="pin-modified">
        {text.sites.modified(formatDay(site.updatedAt, dateLocale()), site.authorName)}
      </p>
    </article>
  );
}
