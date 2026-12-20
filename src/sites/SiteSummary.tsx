import { text } from "../i18n/text";
import { depthText } from "../ui/depth-text";
import { SummaryCard } from "../ui/SummaryCard";
import { SiteActions } from "./SiteActions";
import type { SiteSheetProps } from "./SiteSheet";

/** The chosen site's card, as a pin's: its name, its lake, its greatest depth, its number of pins and its actions. */
export function SiteSummary(props: SiteSheetProps & { onOpen: () => void }) {
  const { site, lakeName, deepest, pinCount, onOpen, onClose } = props;
  return (
    <SummaryCard
      kind={text.sites.kind}
      name={site.name}
      place={lakeName}
      onOpen={onOpen}
      onClose={onClose}
      actions={<SiteActions {...props} />}
    >
      {deepest && <span className="number">{depthText(deepest)}</span>}
      <span className="pin-summary-aside">
        {pinCount > 0 && `${deepest ? text.sites.maxDepthAside : text.sites.noDepth} · `}
        {text.sites.pinCount(pinCount)}
      </span>
    </SummaryCard>
  );
}
