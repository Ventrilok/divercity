import { useEffect, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";

/** Below 768 px the field waits behind a magnifying glass, then covers the whole top bar until it is closed. */
export function usePhoneBar(input: RefObject<HTMLInputElement | null>) {
  const [shown, setShown] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  // Drawn at once: an iPhone opens its keyboard only for a field focused within the tap itself.
  const show = () => {
    flushSync(() => setShown(true));
    input.current?.focus();
  };
  const hide = () => {
    flushSync(() => setShown(false));
    opener.current?.focus();
  };
  return { shown, setShown, show, hide, opener };
}

/** Tells the style sheet where the on-screen keyboard starts, as it covers the page without resizing it. */
export function useKeyboardTop(area: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const measure = () => {
      const top = viewport.offsetTop + viewport.height;
      area.current?.style.setProperty("--keyboard-top", `${top}px`);
    };
    measure();
    viewport.addEventListener("resize", measure);
    viewport.addEventListener("scroll", measure);
    return () => {
      viewport.removeEventListener("resize", measure);
      viewport.removeEventListener("scroll", measure);
    };
  }, [area]);
}
