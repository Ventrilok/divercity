import { useState } from "react";
import { readBoudryDepth } from "./boudry-depth";
import { createPointerReading, type Reading } from "./pointer-reading";

const NO_READING = () => {};

/** The depth under the pointer. Paused while placing: the readout is hidden and starts again blank. */
export function useDepthReading(placing: boolean) {
  const [reading, setReading] = useState<Reading | null>(null);
  const [readAt] = useState(() => createPointerReading(readBoudryDepth, setReading));
  const [wasPlacing, setWasPlacing] = useState(placing);
  if (placing !== wasPlacing) {
    setWasPlacing(placing);
    setReading(null);
  }
  return placing ? { reading: null, readAt: NO_READING } : { reading, readAt };
}
