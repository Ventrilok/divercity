type Point = { x: number; y: number };
/** In pixels, from the map's top left corner, or from the point for a marker's edges. */
export type Box = { left: number; top: number; right: number; bottom: number };

/** What shows on the map around the chosen pin or site, once drawn. */
export type Room = {
  map: { width: number; height: number };
  marker: Box;
  /** The card held at the point: its height, and how far from the point it stands above it and below it. */
  card: { height: number; above: number; below: number } | null;
  /** The buttons on the right of the map. */
  tools: readonly Box[];
  /** What lies at the foot of the map: the scale, the credit, the depth or the short card. */
  foot: readonly Box[];
};

const within = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

function covers(box: Box, at: Point, marker: Box): boolean {
  const apartX = at.x + marker.right <= box.left || at.x + marker.left >= box.right;
  const apartY = at.y + marker.bottom <= box.top || at.y + marker.top >= box.bottom;
  return !apartX && !apartY;
}

/** The height of a point whose card fits above it, or below it and above the credit; with neither, room is made above. */
function withCard(y: number, { map, marker, card, foot }: Room): number {
  if (!card) return y;
  // One pixel more: on the very line, the map would put the card below.
  const fitsAboveFrom = card.height + card.above + 1;
  const fitsBelowTo =
    Math.min(map.height, ...foot.map(({ top }) => top)) - card.below - card.height;
  if (y >= fitsAboveFrom || y <= fitsBelowTo) return y;
  return Math.min(fitsAboveFrom, map.height - marker.bottom);
}

/** How far the point slides on the screen for its marker and its card to be in sight: just enough, zero if they are. */
export function slideToShow(point: Point, room: Room): Point {
  const { map, marker, tools, foot } = room;
  const at = {
    x: within(point.x, -marker.left, map.width - marker.right),
    y: within(point.y, -marker.top, map.height - marker.bottom),
  };
  at.y = withCard(at.y, room);
  const clearOfTools = () => {
    for (const tool of tools) if (covers(tool, at, marker)) at.x = tool.left - marker.right;
  };
  clearOfTools();
  for (const box of foot) if (covers(box, at, marker)) at.y = box.top - marker.bottom;
  // Moved up, it may have come under a button.
  clearOfTools();
  return { x: at.x - point.x, y: at.y - point.y };
}
