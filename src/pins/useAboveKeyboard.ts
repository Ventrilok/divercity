import { useEffect, type RefObject } from "react";

/** A browser's own bars hide less than this, a keyboard more. */
const KEYBOARD_MIN_PX = 150;
/** With less room than this, as on a phone held sideways, a form would not fit: it stays in its place. */
const ROOM_MIN_PX = 160;

// The height is multiplied by the scale so that a page zoomed in with two fingers is not taken for a keyboard.
function keyboardOpen({ height, scale }: VisualViewport): boolean {
  const hiddenPx = document.documentElement.clientHeight - height * scale;
  return hiddenPx > KEYBOARD_MIN_PX && height >= ROOM_MIN_PX;
}

function place(panel: HTMLElement, viewport: VisualViewport): void {
  panel.style.setProperty("--visible-top", `${viewport.offsetTop}px`);
  panel.style.setProperty("--visible-height", `${viewport.height}px`);
  const wasOpen = panel.dataset.keyboard === "true";
  const typing = panel.contains(document.activeElement);
  // Opened for the search, the keyboard must not bring the panel over it.
  if (!keyboardOpen(viewport) || !(wasOpen || typing)) {
    delete panel.dataset.keyboard;
    return;
  }
  panel.dataset.keyboard = "true";
  if (!wasOpen) document.activeElement?.scrollIntoView({ block: "nearest" });
  // Safari slides the page to where the field was before the panel moved, at times past the page's end, and then
  // reports less room than there is. The panel holds all there is to see: the page goes back to its top.
  window.scrollTo(0, 0);
}

/**
 * Marks the panel with `data-keyboard` while the on-screen keyboard is open for one of its fields, and tells the style
 * sheet what the keyboard leaves in sight, as it covers the page without resizing it.
 */
export function useAboveKeyboard(panel: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const measure = () => {
      if (panel.current) place(panel.current, viewport);
    };
    measure();
    viewport.addEventListener("resize", measure);
    viewport.addEventListener("scroll", measure);
    return () => {
      viewport.removeEventListener("resize", measure);
      viewport.removeEventListener("scroll", measure);
    };
  }, [panel]);
}
