import { text } from "../i18n/text";
import { CardDepth } from "../ui/CardDepth";
import { IconButton } from "../ui/IconButton";
import "../ui/sheet.css";
import "../ui/summary.css";
import "./pin-preview.css";

/** What a site's card says: its lake, its deepest pin and its number of pins. */
export type SiteFacts = {
  lake: string | null;
  depth: string | null;
  depthSource: keyof typeof text.depthSources | null;
  pinCount: number;
};

type Props = SiteFacts & { name: string; directions: string; onShare: () => void };

/**
 * The site's card, above its label under the pointer or the keyboard, as a pin's: its name, lake, greatest depth and
 * number of pins, and two icons. A press elsewhere on the card reaches the label, which opens the whole sheet.
 */
export function SitePreview({ name, lake, depth, depthSource, pinCount, ...does }: Props) {
  const count = text.sites.pinCount(pinCount);
  return (
    <span className="pin-marker-preview">
      <span className="pin-sheet-head" aria-hidden="true">
        <span className="pin-badge site-badge" />
        <span className="pin-sheet-title">
          <span className="pin-type">{text.sites.kind}</span>
          <span className="pin-summary-name">{name}</span>
          {lake && <span className="pin-place">{lake}</span>}
        </span>
      </span>
      <span aria-hidden="true">
        <CardDepth
          depth={depth}
          source={depthSource}
          none={text.sites.noDepth}
          aside={depth ? [text.sites.maxDepthLabel, count] : [count]}
        />
      </span>
      <span className="pin-preview-actions">
        <IconButton icon="directions" name={text.sites.directions} href={does.directions} />
        <IconButton icon="link" name={text.share.button} onPress={does.onShare} />
      </span>
    </span>
  );
}
