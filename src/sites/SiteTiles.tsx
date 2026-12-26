import { text } from "../i18n/text";
import { DepthTile } from "../ui/DepthTile";
import { SheetTile } from "../ui/SheetTile";
import type { SiteSheetProps } from "./SiteSheet";

/** A site's two key facts: the depth of its deepest pin, and its number of pins, which leads to them. */
export function SiteTiles({
  deepest,
  pinCount,
  pinsLink,
}: Pick<SiteSheetProps, "deepest" | "pinCount" | "pinsLink">) {
  return (
    <div className="sheet-tiles">
      <DepthTile
        label={text.sites.deepestPin}
        depthM={deepest?.depthM ?? null}
        none={text.sites.noDepth}
      />
      <SheetTile icon="place" label={text.pins.title}>
        {pinsLink ?? <span className="sheet-tile-none">{text.sites.pinCount(pinCount)}</span>}
      </SheetTile>
    </div>
  );
}
