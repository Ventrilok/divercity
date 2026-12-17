import { useEffect, useRef } from "react";
import type { Site } from "../data/site-row";
import type { Failure } from "../data/write-result";
import { dateLocale, text } from "../i18n/text";
import { formatDay } from "../lib/format";
import { depthText } from "../ui/depth-text";
import { PositionFact } from "../ui/PositionFact";
import { SheetActions, type RemoveControl } from "../ui/SheetActions";
import { SheetHead } from "../ui/SheetHead";
import { siteFailureText } from "./site-failures";
import "../ui/sheet.css";
import "./site-sheet.css";

/** A depth as a pin carries it: a depth read from the map is an estimate. */
export type DepthReading = { depthM: number | null; depthSource: string | null };

export type SiteSheetProps = {
  site: Site;
  /** The name of the site's lake, once the lakes are read. */
  lakeName: string | null;
  /** The deepest of the site's live pins that have a depth. */
  deepest: DepthReading | null;
  /** The site's live pins. */
  pinCount: number;
  /** `null` for a visitor, and while the session is unknown. */
  actions: { onEdit: () => void; remove: RemoveControl } | null;
  /** A visitor is invited to sign in; not while the session is unknown. */
  invite: boolean;
  /** Why the last deletion was refused, such as pins still on the site. */
  failure: Failure | null;
  onClose: () => void;
};

/** A site's sheet, laid out as a pin's: what it is, its lake, its deepest pin, its entry, its pins and its text. */
export function SiteSheet(props: SiteSheetProps) {
  const { site, deepest, actions, failure } = props;
  const title = useRef<HTMLHeadingElement>(null);

  // Put on the page after the panel is drawn: the title takes the keyboard on the next frame.
  useEffect(() => {
    const frame = requestAnimationFrame(() => title.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [site.id]);

  return (
    <article className="pin-sheet site-sheet">
      <SheetHead kind={text.sites.kind} name={site.name} titleRef={title} onClose={props.onClose}>
        {props.lakeName && <p className="site-sheet-lake">{props.lakeName}</p>}
      </SheetHead>
      <div className="pin-facts">
        <div className="pin-fact">
          <span className="pin-label">{text.sites.maxDepthLabel}</span>
          <span className={deepest ? "pin-fact-depth number" : "pin-fact-none"}>
            {deepest ? depthText(deepest) : text.sites.noDepth}
          </span>
        </div>
        <PositionFact point={site.entry} />
      </div>
      <p className="site-sheet-count">{text.sites.pinCount(props.pinCount)}</p>
      {site.description !== "" && <p className="pin-note">{site.description}</p>}
      <p className="pin-modified">
        {text.sites.modified(formatDay(site.updatedAt, dateLocale()), site.authorName)}
      </p>
      {actions && (
        <SheetActions
          onEdit={actions.onEdit}
          remove={actions.remove}
          question={text.sites.confirmRemove}
        />
      )}
      {failure && <p role="alert">{siteFailureText(failure)}</p>}
      {props.invite && <p className="pin-invite">{text.pins.signInToEdit}</p>}
    </article>
  );
}
