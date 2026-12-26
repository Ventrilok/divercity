import { useState } from "react";
import type { Wgs84 } from "../lib/coords";
import { readDepth } from "./lake-depth";
import { latestOnly, STALE } from "./latest-only";

export interface Reading {
  point: Wgs84;
  depthM: number | null;
  fromTap: boolean;
}

/** What the depth under the pointer is for: the map's label, or the choice of a measure's points; else it is hidden. */
export type ReadingUse = "label" | "measure" | "none";

/** The depth under the pointer. Each new use starts blank. */
export function useDepthReading(use: ReadingUse) {
  const [reading, setReading] = useState<Reading | null>(null);
  const [readAt] = useState(() => {
    const latest = latestOnly<number | null>();
    return (point: Wgs84, fromTap: boolean) =>
      void latest(readDepth(point)).then((depthM) => {
        if (depthM !== STALE) setReading({ point, depthM, fromTap });
      });
  });
  const [lastUse, setLastUse] = useState(use);
  if (use !== lastUse) {
    setLastUse(use);
    setReading(null);
  }
  return { reading: use === "none" ? null : reading, readAt };
}
