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
  const centred = useRef(following);
  useLayoutEffect(() => {
    centred.current = following || wasFollowing.current;
    wasFollowing.current = following;
    mapRef.current?.resize(ADJUSTMENT);
  }, [mapRef, key, following]);
  useKeptPicture(mapRef, centred, ready);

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
    // A panel that slides open or shut resizes the map for a while: the place is looked at once it is done.
    let settle = 0;
    const onResize = () => {
      clearTimeout(settle);
      settle = window.setTimeout(slideOnceStill, SETTLE_MS);
    };
    map.on("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      map.off("moveend", onNextFrame);
      map.off("resize", onResize);
    };
  }, [mapRef, key, following, ready]);
}

/** How long the map's size stays the same before a panel's slide counts as done. */
const SETTLE_MS = 80;

type Box = { left: number; right: number; top: number; bottom: number };

/**
 * A panel that opens, closes or slides changes the map's size: the map would keep its centre and shift the picture by
 * half the change. At each new size it gives that half back, so the picture stays where it was on screen; not while a
 * point follows the map, whose centre is what stays, nor during a move, which goes on to its own end.
 */
function useKeptPicture(
  mapRef: RefObject<MapRef | null>,
  centred: RefObject<boolean>,
  ready: boolean,
): void {
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    let last: Box = map.getContainer().getBoundingClientRect();
    const onResize = () => {
      const now = map.getContainer().getBoundingClientRect();
      const dx = (now.left + now.right - last.left - last.right) / 2;
      const dy = (now.top + now.bottom - last.top - last.bottom) / 2;
      last = now;
      if (centred.current || map.isMoving() || (dx === 0 && dy === 0)) return;
      map.panBy([dx, dy], { animate: false }, ADJUSTMENT);
    };
    map.on("resize", onResize);
    return () => {
      map.off("resize", onResize);
    };
  }, [mapRef, centred, ready]);
}
