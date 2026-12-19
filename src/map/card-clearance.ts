/** What marks the chosen place on the map: a pin's drop or a site's label. */
export type MarkerKind = "pin" | "site";

// The chosen drop is 44 px tall above its point: a card above it, or beside it, clears it; a card below points at
// its tip.
const DROP_CLEARANCE = {
  top: [0, 8],
  "top-left": [0, 8],
  "top-right": [0, 8],
  bottom: [0, -50],
  "bottom-left": [0, -50],
  "bottom-right": [0, -50],
  left: [22, -22],
  right: [-22, -22],
  center: [0, 0],
} satisfies Record<string, [number, number]>;

// A site's label is 28 px tall, centred on its point, and runs to the right of it: a card above or below clears it;
// one beside it points at its dot.
const LABEL_CLEARANCE = {
  top: [0, 16],
  "top-left": [0, 16],
  "top-right": [0, 16],
  bottom: [0, -16],
  "bottom-left": [0, -16],
  "bottom-right": [0, -16],
  left: [0, 0],
  right: [-12, 0],
  center: [0, 0],
} satisfies Record<string, [number, number]>;

/** How far from its point a card stands, by the side of the card that faces the point. */
export const CARD_CLEARANCE = { pin: DROP_CLEARANCE, site: LABEL_CLEARANCE };
