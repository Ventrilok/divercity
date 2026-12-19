import type { ReactNode } from "react";
import { Popup } from "react-map-gl/maplibre";
import type { Wgs84 } from "../lib/coords";
import "./anchored-card.css";
import { CARD_CLEARANCE, type MarkerKind } from "./card-clearance";

/**
 * What a card on the map shows, the point it points at and the marker drawn there, which the card keeps clear of; a
 * new `id` makes a new card.
 */
export type MapCard = { id: string; point: Wgs84; marker: MarkerKind; content: ReactNode };

/**
 * A card held on the map by a small arrow at its point. The map places it above the point, or below, or beside it,
 * where it fits; it follows the point as the map moves.
 */
export function AnchoredCard({ card }: { card: MapCard }) {
  return (
    <Popup
      longitude={card.point.lon}
      latitude={card.point.lat}
      offset={CARD_CLEARANCE[card.marker]}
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
