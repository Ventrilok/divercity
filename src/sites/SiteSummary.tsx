import type { Site } from "../data/site-row";
import { text } from "../i18n/text";
import { depthText } from "../ui/depth-text";
import { SummaryCard } from "../ui/SummaryCard";
import type { DepthReading } from "./SiteSheet";

type Props = {
  site: Site;
  /** The name of the site's lake, once the lakes are read. */
  lakeName: string | null;
  /** The deepest of the site's live pins that have a depth. */
  deepest: DepthReading | null;
  /** The site's live pins. */
  pinCount: number;
  onOpen: () => void;
  /** `null` for a visitor. */
  onEdit: (() => void) | null;
  onClose: () => void;
};

/** The chosen site's short card, as a pin's: its name, its lake, its greatest depth and its number of pins. */
export function SiteSummary({ site, lakeName, deepest, pinCount, ...card }: Props) {
  return (
    <SummaryCard kind={text.sites.kind} name={site.name} place={lakeName} {...card}>
      {deepest && <span className="number">{depthText(deepest)}</span>}
      <span className="pin-summary-aside">
        {pinCount > 0 && `${deepest ? text.sites.maxDepthAside : text.sites.noDepth} · `}
        {text.sites.pinCount(pinCount)}
      </span>
    </SummaryCard>
  );
}
