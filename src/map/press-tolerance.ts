/** MapLibre's own default: how far a pointer may drift, in pixels, before a press becomes a drag. */
export const MOUSE_TOLERANCE_PX = 3;
/** Real fingers jitter more than that during a long press. */
export const FINGER_TOLERANCE_PX = 8;

/** Always a number: an explicit `undefined` would replace MapLibre's default and drop the drag threshold to 1 px. */
export function pressTolerance(coarsePointer: boolean): number {
  return coarsePointer ? FINGER_TOLERANCE_PX : MOUSE_TOLERANCE_PX;
}
