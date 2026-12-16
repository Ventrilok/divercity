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
};

/** The panel's fold on a phone: unfolded, it holds the whole sheet; « Voir la fiche » unfolds it. */
type Fold = { open: boolean; onOpen: () => void };

/**
 * Where the open site's sheet shows, as a pin's: wider than a phone, as a card held at the site's entry. On a phone,
 * in the panel when it is unfolded, else as a short card at the foot of the map. Closed by its cross, the sheet gives
 * the keyboard to the site's label.
 */
export function siteSheetPlace(
  sheet: SiteSheetProps | null,
  wide: boolean,
  fold: Fold,
): SiteSheetPlace {
  if (!sheet) return { panelSheet: null, footCard: null, mapCard: null };
  const { site } = sheet;
  const onClose = () => {
    sheet.onClose();
    focusSiteMarker(site.id);
  };
  const whole = <SiteSheet key={site.id} {...sheet} onClose={onClose} />;
  if (wide) {
    const mapCard: MapCard = { id: site.id, point: site.entry, marker: "site", content: whole };
    return { panelSheet: null, footCard: null, mapCard };
  }
  if (fold.open) return { panelSheet: whole, footCard: null, mapCard: null };
  const summary = (
    <SiteSummary
      site={site}
      deepest={sheet.deepest}
      onOpen={fold.onOpen}
      onEdit={sheet.actions?.onEdit ?? null}
      onClose={onClose}
    />
  );
  return { panelSheet: null, footCard: summary, mapCard: null };
}
