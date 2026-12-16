import type { Lv95 } from "../src/lib/coords";

// LV95 as a diver copies it from swisstopo: to the metre, with Swiss grouping. The site no longer shows LV95.
function swissGrouped(valueM: number): string {
  return Math.round(valueM)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, "'");
}

export function formatLv95(point: Lv95): string {
  return `${swissGrouped(point.e)}, ${swissGrouped(point.n)}`;
}
