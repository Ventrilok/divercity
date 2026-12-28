import { wgs84ToLv95, type Wgs84 } from "./coords";
import { SWISS_BORDER } from "./swiss-border";

const RINGS = SWISS_BORDER.map((ring) =>
  ring.split(" ").map((point) => {
    const [e = NaN, n = NaN] = point.split(",").map(Number);
    return { e: e * 10, n: n * 10 };
  }),
);

/** Whether the point is in Switzerland, enclaves left out; within 100 m of the border, either answer may come. */
export function isInSwitzerland(point: Wgs84): boolean {
  const { e, n } = wgs84ToLv95(point);
  let inside = false;
  for (const ring of RINGS) {
    // A line drawn east from an inside point crosses the border an odd number of times.
    ring.forEach((a, index) => {
      const b = ring[index + 1] ?? ring[0];
      if (!b || a.n > n === b.n > n) return;
      if (e < a.e + ((n - a.n) * (b.e - a.e)) / (b.n - a.n)) inside = !inside;
    });
  }
  return inside;
}
