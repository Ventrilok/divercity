import { useEffect, useRef, useState } from "react";
import type { Wgs84 } from "../lib/coords";
import type { MenuRequest } from "./useMapMenu";

/**
 * Holds a press until the finger or button is up, then hands it on. The hand-off waits two frames: the mouse
 * events and the click a browser may send after a touch are over before the menu opens and takes the focus,
 * and they find the press still held. `held` is the pressed point while a finger holds it, for its mark.
 */
export function useStartAfterRelease(onRelease: (request: MenuRequest) => void, enabled: boolean) {
  const frames = useRef(0);
  const pending = useRef<MenuRequest | null>(null);
  const scheduled = useRef(false);
  const [held, setHeld] = useState<Wgs84 | null>(null);

  const cancel = () => {
    cancelAnimationFrame(frames.current);
    pending.current = null;
    scheduled.current = false;
    setHeld(null);
  };
  // Pending work must not outlive the map, nor a measure that starts.
  useEffect(() => {
    if (!enabled) cancel();
    return cancel;
  }, [enabled]);

  const release = () => {
    const request = pending.current;
    // A second release during the frame wait (emulated mouse events after a touch) must not hand it on twice.
    if (!request || scheduled.current) return;
    scheduled.current = true;
    frames.current = requestAnimationFrame(() => {
      frames.current = requestAnimationFrame(() => {
        cancel();
        onRelease(request);
      });
    });
  };
  return {
    hold: (request: MenuRequest, visible: boolean) => {
      pending.current = request;
      if (visible) setHeld(request.target.point);
    },
    isHeld: () => pending.current !== null,
    isScheduled: () => scheduled.current,
    release,
    cancel,
    held,
  };
}
