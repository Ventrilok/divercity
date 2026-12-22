import { text } from "../i18n/text";
import { CardDepth } from "../ui/CardDepth";
import { depthText } from "../ui/depth-text";
import { SummaryCard } from "../ui/SummaryCard";
import { SiteActions } from "./SiteActions";
import type { SiteSheetProps } from "./SiteSheet";

/** The chosen site's card, as a pin's: its name, its lake, its greatest depth, its number of pins and its actions. */
export function SiteSummary(props: SiteSheetProps & { onOpen: () => void }) {
  const { site, lakeName, deepest, pinCount, onOpen, onClose } = props;
  return (
    <SummaryCard
      badge={<span className="pin-badge site-badge" aria-hidden="true" />}
      kind={text.sites.kind}
      name={site.name}
      place={lakeName}
      onOpen={onOpen}
      onClose={onClose}
      actions={<SiteActions {...props} />}
    >
      <CardDepth
        depth={deepest ? depthText(deepest) : null}
        source={deepest?.depthSource ?? null}
        none={text.sites.noDepth}
        aside={
          deepest
            ? [text.sites.maxDepthLabel, text.sites.pinCount(pinCount)]
            : [text.sites.pinCount(pinCount)]
        }
      />
    </SummaryCard>
  );
}
