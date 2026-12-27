import type { Wgs84 } from "../lib/coords";
import { samePoint } from "../lib/same-point";

export type PinDepth = { point: Wgs84; depthM: number | null };

/** The depth saved with the pin at this very point; `null` beside the pins. A measure from a pin starts at its point. */
export function pinDepthAt(pins: readonly PinDepth[], point: Wgs84): number | null {
  const here = pins.find((pin) => pin.depthM !== null && samePoint(pin.point, point));
  return here?.depthM ?? null;
}
