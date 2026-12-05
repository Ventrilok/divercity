export const LONG_PRESS_MS = 500;
export const LONG_PRESS_TOLERANCE_PX = 10;

/** Starts timing a finger that came down at (x, y): `onLongPress` fires unless it moves too far or is cancelled. */
export function startLongPress(x: number, y: number, onLongPress: () => void) {
  const timer = setTimeout(onLongPress, LONG_PRESS_MS);
  const cancel = () => clearTimeout(timer);
  const move = (nextX: number, nextY: number) => {
    if (Math.hypot(nextX - x, nextY - y) > LONG_PRESS_TOLERANCE_PX) cancel();
  };
  return { move, cancel };
}
