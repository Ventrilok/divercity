import { useState } from "react";
import type { Wgs84 } from "../lib/coords";
import { readDepth } from "./lake-depth";
import { latestOnly, STALE } from "./latest-only";

export interface Reading {
  point: Wgs84;
  depthM: number | null;
  fromTap: boolean;
}

const NO_READING = () => {};

/** The depth under the pointer. Paused while placing or measuring: the readout is hidden and starts again blank. */
export function useDepthReading(paused: boolean) {
  const [reading, setReading] = useState<Reading | null>(null);
  const [readAt] = useState(() => {
    const latest = latestOnly<number | null>();
    return (point: Wgs84, fromTap: boolean) =>
      void latest(readDepth(point)).then((depthM) => {
        if (depthM !== STALE) setReading({ point, depthM, fromTap });
      });
  });
  const [wasPaused, setWasPaused] = useState(paused);
  if (paused !== wasPaused) {
    setWasPaused(paused);
    setReading(null);
  }
  return paused ? { reading: null, readAt: NO_READING } : { reading, readAt };
}
