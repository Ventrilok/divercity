// A pin's card is up to 420 px tall with its actions on two rows, and the bar at the foot of the map takes 70 px.
const ROOM_BELOW_PX = 490;
// The pin stays below the filters at the top of the map.
const ROOM_ABOVE_PX = 80;

/** How far above the middle of the map a chosen pin goes, so its card fits under it. */
export function cardLiftPx(mapHeightPx: number): number {
  const wanted = ROOM_BELOW_PX - mapHeightPx / 2;
  const most = mapHeightPx / 2 - ROOM_ABOVE_PX;
  return Math.max(0, Math.min(wanted, most));
}
