import { text } from "../i18n/text";
import type { DepthBadge } from "../ui/CardDepth";
import { SheetTile } from "../ui/SheetTile";

/** When the pin was last seen and by how many divers, or since when nobody saw it; « — » while that is not known. */
export function SeenTile({ badge }: { badge: DepthBadge | null }) {
  return (
    <SheetTile icon="eye" label={text.sightings.last}>
      <span className="sheet-tile-seen" data-seen={badge?.seen} data-old={badge?.old}>
        {badge?.value ?? "—"}
      </span>{" "}
      {badge && <span className="sheet-tile-detail">{badge.lines[1]}</span>}
    </SheetTile>
  );
}
