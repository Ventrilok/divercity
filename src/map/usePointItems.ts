import { useState, type RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import { pinLink, placeLink, siteLink, type MapLayer } from "../lib/map-link";
import { shareOrCopy, type ShareStatus } from "../lib/share-or-copy";
import type { MenuItem } from "../ui/menu-focus";
import type { MenuTarget } from "./useMapMenu";

/** What a pin's menu does with the pin, for a signed-in diver. */
export type PinMenu = { onEdit: (id: string) => void; onAskDelete: (id: string) => void };

export type PointActions = {
  layer: MapLayer;
  measure: { startAt: (point: Wgs84) => void };
  /** Called when a measure starts, as with the measure button. */
  onMeasureStart: () => void;
  /** `null` for a visitor, who cannot place a pin. */
  onPlaceStart: ((point: Wgs84) => void) | null;
  /** `null` for a visitor, who can only measure from a pin and share it. */
  pinMenu: PinMenu | null;
  /** « Partager » in a pin's menu, for everyone. */
  onPinShare: (id: string) => void;
};

/** What the menu of a point of the map or of a pin offers, and how the last place shared from it went. */
export function usePointItems(mapRef: RefObject<MapRef | null>, actions: PointActions) {
  const { layer, measure, onMeasureStart, onPlaceStart, pinMenu, onPinShare } = actions;
  const [shareStatus, setShareStatus] = useState<ShareStatus>(null);

  const shareUrl = (url: string) => {
    setShareStatus(null);
    void shareOrCopy(text.mapMenu.shareTitle, url).then(setShareStatus);
  };
  // The link keeps the zoom and the basemap of the moment, centred on the point; with a site, it opens its sheet too.
  const share = (point: Wgs84, siteId: string | null = null) => {
    const map = mapRef.current;
    if (!map) return;
    const view = { ...point, zoom: map.getZoom(), layer };
    const { origin } = window.location;
    shareUrl(siteId === null ? placeLink(origin, view) : siteLink(origin, view, siteId));
  };
  const measureFrom = (point: Wgs84) => {
    measure.startAt(point);
    onMeasureStart();
  };

  const pinItems = (pinId: string): MenuItem[] =>
    pinMenu
      ? [
          { label: text.pins.edit, onChoose: () => pinMenu.onEdit(pinId) },
          { label: text.pins.remove, onChoose: () => pinMenu.onAskDelete(pinId) },
        ]
      : [];
  const itemsFor = (target: MenuTarget): MenuItem[] => {
    const { point } = target;
    const measureItem = { label: text.mapMenu.measureFrom, onChoose: () => measureFrom(point) };
    if (target.kind === "pin") {
      const { pinId } = target;
      const shareItem = { label: text.mapMenu.share, onChoose: () => onPinShare(pinId) };
      return [...pinItems(pinId), measureItem, shareItem];
    }
    return [
      ...(onPlaceStart ? [{ label: text.pins.add, onChoose: () => onPlaceStart(point) }] : []),
      measureItem,
      { label: text.mapMenu.sharePlace, onChoose: () => share(point) },
    ];
  };
  const shareSite = (site: { id: string; entry: Wgs84 }) => share(site.entry, site.id);
  // From a card under the pointer: the pin's link, without opening it; the outcome shows on the map.
  const sharePin = (pinId: string) => shareUrl(pinLink(window.location.origin, pinId));
  return {
    itemsFor,
    measureFrom,
    shareSite,
    sharePin,
    shareStatus,
    clearShare: () => setShareStatus(null),
  };
}
