export type Size = { width: number; height: number };

/**
 * Where a menu asked at `at` goes, in pixels inside the map: its top-left corner on the point, or, where it
 * would cross the right or bottom edge, ending at the point instead, or at the bottom edge for a point below
 * it. Never past the top or left edge.
 */
export function menuPosition(
  at: { x: number; y: number },
  menu: Size,
  map: Size,
): { left: number; top: number } {
  const left = at.x + menu.width > map.width ? at.x - menu.width : at.x;
  const top = at.y + menu.height > map.height ? Math.min(at.y, map.height) - menu.height : at.y;
  return { left: Math.max(0, left), top: Math.max(0, top) };
}
