import { useEffect, useRef, useState } from "react";
import type { Wgs84 } from "../lib/coords";

/**
 * Holds the point of a press until the finger or button is up, then starts the placement there. The map
 * eases to the point, and MapLibre stops the camera in the frame that follows a release: the start waits
 * two frames. `dropped` is the point while it is held, for the pin drawn under the finger.
 */
export function useStartAfterRelease(onStart: ((point: Wgs84) => void) | null, enabled: boolean) {
  const frames = useRef(0);
  const pending = useRef<Wgs84 | null>(null);
  const scheduled = useRef(false);
  const [dropped, setDropped] = useState<Wgs84 | null>(null);

  const cancel = () => {
    cancelAnimationFrame(frames.current);
    pending.current = null;
    scheduled.current = false;
    setDropped(null);
  };
  // Pending work must not outlive the map, nor a measure that starts.
  useEffect(() => {
    if (!enabled) cancel();
    return cancel;
  }, [enabled]);

  const release = () => {
    const point = pending.current;
    // A second release during the frame wait (emulated mouse events after a touch) must not chain another start.
    if (!point || scheduled.current) return;
    scheduled.current = true;
    frames.current = requestAnimationFrame(() => {
      frames.current = requestAnimationFrame(() => {
        cancel();
        onStart?.(point);
      });
    });
  };
  return {
    hold: (point: Wgs84, visible: boolean) => {
      pending.current = point;
      if (visible) setDropped(point);
    },
    isHeld: () => pending.current !== null,
    isScheduled: () => scheduled.current,
    release,
    cancel,
    dropped,
  };
}
