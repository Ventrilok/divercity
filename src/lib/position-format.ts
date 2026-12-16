import type { Wgs84 } from "./coords";

/** How every pin's and site's position is shown. Five decimals of a degree are about a metre. */
export function formatPosition(point: Wgs84): string {
  return `${point.lat.toFixed(5)}, ${point.lon.toFixed(5)}`;
}
