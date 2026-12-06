import { useState } from "react";
import { readBoudryDepth } from "./boudry-depth";
import { createPointerReading, type Reading } from "./pointer-reading";

const NO_READING = () => {};

/** The depth under the pointer. Paused while placing or measuring: the readout is hidden and starts again blank. */
export function useDepthReading(paused: boolean) {
  const [reading, setReading] = useState<Reading | null>(null);
  const [readAt] = useState(() => createPointerReading(readBoudryDepth, setReading));
  const [wasPaused, setWasPaused] = useState(paused);
  if (paused !== wasPaused) {
    setWasPaused(paused);
    setReading(null);
  }
  return paused ? { reading: null, readAt: NO_READING } : { reading, readAt };
}
