import { useState, type RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { fr } from "../i18n/fr";
import type { Wgs84 } from "../lib/coords";
import { placeLink, type MapLayer } from "../lib/map-link";
import { shareOrCopy, type ShareStatus } from "../lib/share-or-copy";
import type { MenuItem } from "../ui/menu-focus";
import type { MenuTarget } from "./useMapMenu";

/** What a pin's menu does with the pin, for a signed-in diver. */
export type PinMenu = { onEdit: (id: string) => void; onAskDelete: (id: string) => void };

export type PointActions = {
  layer: MapLayer;
  measure: { start: () => void; add: (point: Wgs84) => void };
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

  // The link keeps the zoom and the basemap of the moment, centred on the point.
  const share = (point: Wgs84) => {
    const map = mapRef.current;
    if (!map) return;
    const url = placeLink(window.location.origin, { ...point, zoom: map.getZoom(), layer });
    setShareStatus(null);
    void shareOrCopy(fr.mapMenu.shareTitle, url).then(setShareStatus);
  };
  const measureFrom = (point: Wgs84) => {
    measure.start();
    measure.add(point);
    onMeasureStart();
  };

  const pinItems = (pinId: string): MenuItem[] =>
    pinMenu
      ? [
          { label: fr.pins.edit, onChoose: () => pinMenu.onEdit(pinId) },
          { label: fr.pins.remove, onChoose: () => pinMenu.onAskDelete(pinId) },
        ]
      : [];
  const itemsFor = (target: MenuTarget): MenuItem[] => {
    const { point } = target;
    const measureItem = { label: fr.mapMenu.measureFrom, onChoose: () => measureFrom(point) };
    if (target.kind === "pin") {
      const { pinId } = target;
      const shareItem = { label: fr.mapMenu.share, onChoose: () => onPinShare(pinId) };
      return [...pinItems(pinId), measureItem, shareItem];
    }
    return [
      ...(onPlaceStart ? [{ label: fr.pins.add, onChoose: () => onPlaceStart(point) }] : []),
      measureItem,
      { label: fr.mapMenu.sharePlace, onChoose: () => share(point) },
    ];
  };
  return { itemsFor, measureFrom, shareStatus, clearShare: () => setShareStatus(null) };
}
