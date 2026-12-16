type Box = { left: number; top: number; right: number; bottom: number };
type Size = { width: number; height: number };

// Between the card and the drop, its arrow included, and between the card and the map's edges.
const GAP_PX = 16;
const MARGIN_PX = 8;
// The arrow stays this far from the card's sides, so it never leaves the card.
const ARROW_INSET_PX = 24;

/**
 * Where a pin's preview card fits in the map: above the drop, unless the map's top edge would cut it, then below; slid
 * sideways, by `shiftPx`, to stay within the map's sides.
 */
export function previewPlacement(
  drop: Box,
  card: Size,
  map: Box,
): { below: boolean; shiftPx: number } {
  const below = drop.top - GAP_PX - card.height < map.top + MARGIN_PX;
  const left = (drop.left + drop.right) / 2 - card.width / 2;
  const overLeftPx = map.left + MARGIN_PX - left;
  const overRightPx = left + card.width - (map.right - MARGIN_PX);
  const shiftPx = overLeftPx > 0 ? overLeftPx : overRightPx > 0 ? -overRightPx : 0;
  const maxShiftPx = card.width / 2 - ARROW_INSET_PX;
  return { below, shiftPx: Math.max(-maxShiftPx, Math.min(maxShiftPx, shiftPx)) };
}
