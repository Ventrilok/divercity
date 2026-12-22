import type { ReactNode } from "react";
import type { MapCard } from "../map/AnchoredCard";
import { focusSiteMarker } from "../map/focus-marker";
import { SiteSheet, type SiteSheetProps } from "../sites/SiteSheet";
import { SiteSummary } from "../sites/SiteSummary";

type SiteSheetPlace = {
  /** The whole sheet, in the panel. */
  panelSheet: ReactNode;
  footCard: ReactNode;
  mapCard: MapCard | null;
  /** What the cross does, for Escape; `null` with no site chosen. */
  onClose: (() => void) | null;
};

/** The panel's fold: unfolded, it holds the whole sheet; a press on the short card unfolds it. */
type Fold = { open: boolean; onOpen: () => void };

const NOTHING = { panelSheet: null, footCard: null, mapCard: null };

/** Where the open site shows, as a pin does. Closed by its cross, it gives the keyboard to the site's label. */
export function siteSheetPlace(
  sheet: SiteSheetProps | null,
  wide: boolean,
  fold: Fold,
): SiteSheetPlace {
  if (!sheet) return { ...NOTHING, onClose: null };
  const { site } = sheet;
  const onClose = () => {
    sheet.onClose();
    focusSiteMarker(site.id);
  };
  if (fold.open) {
    const whole = <SiteSheet key={site.id} {...sheet} onClose={onClose} />;
    return { ...NOTHING, panelSheet: whole, onClose };
  }
  const card = (
    <SiteSummary
      key={site.id}
      site={site}
      lakeName={sheet.lakeName}
      deepest={sheet.deepest}
      pinCount={sheet.pinCount}
      onOpen={fold.onOpen}
      onEdit={sheet.actions?.onEdit ?? null}
      onClose={onClose}
    />
  );
  if (!wide) return { ...NOTHING, footCard: card, onClose };
  const mapCard: MapCard = { id: site.id, point: site.entry, marker: "site", content: card };
  return { ...NOTHING, mapCard, onClose };
}
