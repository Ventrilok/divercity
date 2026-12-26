import { text } from "../i18n/text";
import type { DepthBadge } from "./CardDepth";
import type { IconButtonProps } from "./IconButton";

/** What a pin's card shows and offers of its sightings. */
export type PinSighting = {
  /** `null` while the counts are not read: nothing is said rather than « Jamais revue ». */
  badge: DepthBadge | null;
  /** When a diver last saw it; `null` if never, or while the counts are not read. */
  lastSeenAt: string | null;
  /** When the signed-in diver last saw it; `null` if never. */
  mineAt: string | null;
  /** « Je l'ai vue », or takes it back; `null` for a visitor, for the pin's author, and while the session is unknown. */
  onToggle: (() => void) | null;
};

/** The round button « Je l'ai vue », dark while the diver's sighting stands, or `null` for who may not confirm. */
export function seenButton({ mineAt, onToggle }: PinSighting): IconButtonProps | null {
  if (!onToggle) return null;
  const pressed = mineAt !== null;
  return {
    icon: "check",
    name: text.sightings.confirm,
    onPress: onToggle,
    pressed,
    tone: pressed ? "dark" : undefined,
  };
}
