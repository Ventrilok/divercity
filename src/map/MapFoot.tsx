import type { ReactNode } from "react";
import { DepthReadout } from "./DepthReadout";
import type { Reading } from "./pointer-reading";

type Props = { notice: ReactNode; card: ReactNode; reading: Reading | null };

/**
 * The foot of the map when nothing else holds it: a notice for the diver, else a card such as the chosen pin's, else
 * the depth under the pointer.
 */
export function MapFoot({ notice, card, reading }: Props) {
  if (notice) return <div className="map-card">{notice}</div>;
  if (card) return card;
  return <DepthReadout reading={reading} />;
}
