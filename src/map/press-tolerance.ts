/** How far a finger may drift, in pixels, during a long press: real fingers jitter more than MapLibre's default 3 px. */
export const FINGER_TOLERANCE_PX = 8;

/** `undefined` leaves MapLibre's default for a mouse; a touch screen gets room for a finger. */
export function pressTolerance(coarsePointer: boolean): number | undefined {
  return coarsePointer ? FINGER_TOLERANCE_PX : undefined;
}
