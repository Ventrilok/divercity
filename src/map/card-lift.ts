// The place stays below the filters at the top of the map.
const ROOM_ABOVE_PX = 80;

// On a phone, the chosen site's short card: up to 173 px tall, 40 px above the foot of the map.
const FOOT_CARD_PX = 214;

/** How far above the middle of a phone's map a place goes to be in the middle of what the short card leaves. */
export function footCardLiftPx(mapHeightPx: number): number {
  return Math.max(0, Math.min(FOOT_CARD_PX / 2, mapHeightPx / 2 - ROOM_ABOVE_PX));
}
