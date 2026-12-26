import type { DepthBadge } from "./CardDepth";

/** What a pin's card shows of its sightings. */
export type PinSighting = {
  /** `null` while the counts are not read: nothing is said rather than « Jamais revue ». */
  badge: DepthBadge | null;
};
