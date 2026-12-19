import { useEffect, useEffectEvent } from "react";
import { listOpen } from "../lib/list-open";

/** Escape, wherever the keyboard is, unless a menu or a list open over the map takes it first. */
export function useEscape(onEscape: (() => void) | null): void {
  const escape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape" && !event.defaultPrevented && !listOpen()) onEscape?.();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => escape(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}
