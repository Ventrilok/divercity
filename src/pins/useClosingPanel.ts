import { useEffect, useRef, useState } from "react";

/** As long as the panel takes to slide shut (`pins.css`). */
export const PANEL_CLOSE_MS = 320;

/**
 * The panel's content, kept a moment after it goes so the panel can slide shut with it: `closing` while it does.
 */
export function useClosingPanel<T>(current: T | null): { shown: T | null; closing: boolean } {
  const last = useRef(current);
  const present = current !== null;
  const [wasPresent, setWasPresent] = useState(present);
  const [closing, setClosing] = useState(false);
  if (present !== wasPresent) {
    setWasPresent(present);
    setClosing(!present);
  }
  useEffect(() => {
    if (current !== null) last.current = current;
  });
  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(() => setClosing(false), PANEL_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [closing]);
  if (present) return { shown: current, closing: false };
  return { shown: closing ? last.current : null, closing };
}
