import { useEffect, useRef } from "react";
import type { Site } from "../data/site-row";
import { text } from "../i18n/text";
import { depthText } from "../ui/depth-text";
import { SheetHead } from "../ui/SheetHead";
import type { DepthReading } from "./SiteSheet";
import "../ui/summary.css";

type Props = {
  site: Site;
  /** The deepest of the site's live pins that have a depth. */
  deepest: DepthReading | null;
  /** « Voir la fiche »: the whole sheet. */
  onOpen: () => void;
  /** `null` for a visitor. */
  onEdit: (() => void) | null;
  onClose: () => void;
};

/** On a phone, the chosen site at the foot of the map, as a pin's short card: its name, its depth, its whole sheet. */
export function SiteSummary({ site, deepest, onOpen, onEdit, onClose }: Props) {
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus();
  }, [site.id]);

  return (
    <article className="pin-summary site-summary">
      <SheetHead kind={text.sites.kind} name={site.name} titleRef={title} onClose={onClose} />
      <p className="pin-summary-depth">
        {deepest ? (
          <>
            <span className="number">{depthText(deepest)}</span>
            <span className="pin-summary-aside">{text.sites.maxDepthLabel}</span>
          </>
        ) : (
          <span className="pin-summary-aside">{text.sites.noDepth}</span>
        )}
      </p>
      <div className="pin-summary-actions">
        <button type="button" className="button-inverse" onClick={onOpen}>
          {text.pins.openSheet}
        </button>
        {onEdit && (
          <button type="button" className="button-secondary" onClick={onEdit}>
            {text.pins.edit}
          </button>
        )}
      </div>
    </article>
  );
}
