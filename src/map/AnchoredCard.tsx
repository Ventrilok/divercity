import type { ReactNode } from "react";
import { Popup } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import "./anchored-card.css";

/**
 * What a card on the map shows, the point it points at and the marker drawn there, which the card keeps clear of; a
 * new `id` makes a new card.
 */
export type MapCard = { id: string; point: Wgs84; marker: "pin" | "site"; content: ReactNode };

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

/**
 * A card held on the map by a small arrow at its point. The map places it above the point, or below, or beside it,
 * where it fits; it follows the point as the map moves.
 */
export function AnchoredCard({ card }: { card: MapCard }) {
  return (
    <Popup
      longitude={card.point.lon}
      latitude={card.point.lat}
      offset={card.marker === "pin" ? DROP_CLEARANCE : LABEL_CLEARANCE}
      maxWidth="none"
      className="anchored-card"
      closeButton={false}
      closeOnClick={false}
      closeOnMove={false}
      // The content puts the keyboard where it belongs.
      focusAfterOpen={false}
    >
      {card.content}
    </Popup>
  );
}
