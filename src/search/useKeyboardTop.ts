import { useEffect, type RefObject } from "react";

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
