import { useState, type RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { fr } from "../i18n/fr";
import type { Wgs84 } from "../lib/coords";
import { placeLink, type MapLayer } from "../lib/map-link";
import { shareOrCopy, type ShareStatus } from "../lib/share-or-copy";
import type { MenuItem } from "./MapMenu";

export type PointActions = {
  layer: MapLayer;
  measure: { start: () => void; add: (point: Wgs84) => void };
  /** Called when a measure starts, as with the measure button. */
  onMeasureStart: () => void;
  /** `null` for a visitor, who cannot place a pin. */
  onPlaceStart: ((point: Wgs84) => void) | null;
};

/** What the menu of a point of the map offers, and how the last place shared from it went. */
export function usePointItems(mapRef: RefObject<MapRef | null>, actions: PointActions) {
  const { layer, measure, onMeasureStart, onPlaceStart } = actions;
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

  const itemsAt = (point: Wgs84): MenuItem[] => [
    ...(onPlaceStart ? [{ label: fr.pins.add, onChoose: () => onPlaceStart(point) }] : []),
    { label: fr.mapMenu.measureFrom, onChoose: () => measureFrom(point) },
    { label: fr.mapMenu.sharePlace, onChoose: () => share(point) },
  ];
  return { itemsAt, shareStatus, clearShare: () => setShareStatus(null) };
}
