import { useEffect, useEffectEvent, useLayoutEffect, useRef, type RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import type { MarkerKind } from "./card-clearance";
import { slideFrom } from "./map-room";
import { ADJUSTMENT } from "./silent-move";

/** The chosen pin or site; its `key` changes with the place and with what shows of it: card, sheet or form. */
export type ShownPlace = { key: string; point: Wgs84; marker: MarkerKind };

type State = {
  /** A point follows the map, at its centre: the centre is what stays, whatever the map's size. */
  following: boolean;
  /** The map has loaded: before, it cannot move. */
  ready: boolean;
};

/**
 * Keeps the picture still when a pin or a site is chosen, opened or closed, then slides it just enough if its marker
 * or its card is out of sight. A move under way is never stopped: the map then looks once it has ended.
 */
export function useShownPlace(
  mapRef: RefObject<MapRef | null>,
  shown: ShownPlace | null,
  { following, ready }: State,
): void {
  const key = shown?.key;
  const wasFollowing = useRef(following);
  useLayoutEffect(() => {
    const centred = following || wasFollowing.current;
    wasFollowing.current = following;
    const map = mapRef.current;
    if (map) takeNewSize(map, centred);
  }, [mapRef, key, following]);

  const slide = useEffectEvent((map: MapRef) => {
    if (!shown) return;
    const { x, y } = slideFrom(map, map.project([shown.point.lon, shown.point.lat]), shown.marker);
    if (Math.hypot(x, y) >= 1) map.panBy([-x, -y], {}, ADJUSTMENT);
  });
  useEffect(() => {
    const map = mapRef.current;
    // A place the link names may be known before the map has loaded: it then slides once it has.
    if (!map || key === undefined || !ready || following) return;
    let frame = 0;
    const slideOnceStill = () => {
      if (map.isMoving()) map.once("moveend", onNextFrame);
      else slide(map);
    };
    // Another move may start as this one ends.
    const onNextFrame = () => {
      frame = requestAnimationFrame(slideOnceStill);
    };
    slideOnceStill();
    return () => {
      cancelAnimationFrame(frame);
      map.off("moveend", onNextFrame);
    };
  }, [mapRef, key, following, ready]);
}

/**
 * The panel that opened or closed changed the map's size: the map would keep its centre and shift the picture by half
 * the change. It takes the size at once, before the screen shows it, and gives that half back.
 */
function takeNewSize(map: MapRef, centred: boolean): void {
  const { clientWidth: width, clientHeight: height } = map.getContainer();
  const canvas = map.getCanvas();
  const wider = width - canvas.clientWidth;
  const taller = height - canvas.clientHeight;
  if (wider === 0 && taller === 0) return;
  map.resize(ADJUSTMENT);
  // A move under way goes on to its own end.
  if (centred || map.isMoving()) return;
  map.panBy([wider / 2, taller / 2], { animate: false }, ADJUSTMENT);
}
