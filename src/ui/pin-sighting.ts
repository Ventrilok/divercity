import { text } from "../i18n/text";
import type { DepthBadge } from "./CardDepth";
import type { IconButtonProps } from "./IconButton";

/** What a pin's card shows and offers of its sightings. */
export type PinSighting = {
  /** `null` while the counts are not read: nothing is said rather than « Jamais revue ». */
  badge: DepthBadge | null;
  /** When the signed-in diver last saw it; `null` if never. */
  mineAt: string | null;
  /** « Je l'ai vue »; `null` for a visitor, for the pin's author, and while the session is unknown. */
  onSeen: (() => void) | null;
  /** « Retirer », offered beside `mineAt`. */
  onWithdraw: () => void;
};

/** The round button « Je l'ai vue », dark once the diver confirmed, or `null` for who may not confirm. */
export function seenButton({ mineAt, onSeen }: PinSighting): IconButtonProps | null {
  if (!onSeen) return null;
  const button = { icon: "check", onPress: onSeen } as const;
  return mineAt === null
    ? { ...button, name: text.sightings.confirm }
    : { ...button, name: text.sightings.confirmAgain, tone: "dark" };
}
