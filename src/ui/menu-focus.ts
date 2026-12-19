import { useEffect, useState, type KeyboardEvent, type RefObject } from "react";

export type MenuItem = { label: string; onChoose: () => void };

const STEPS: Partial<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

/** On a menu's keys: the arrows move the focus one item on, wrapping round at both ends. */
export function stepFocus(event: KeyboardEvent<HTMLElement>) {
  const step = STEPS[event.key];
  if (step === undefined) return;
  event.preventDefault();
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  const index = items.findIndex((item) => item === document.activeElement);
  items[(index + step + items.length) % items.length]?.focus();
}

/**
 * Focus on the first item while the menu is open. A press anywhere outside `area` closes it, and still does what it
 * does; Escape closes it and gives the focus back to where it was.
 */
export function useMenuFocus(area: RefObject<HTMLElement | null>, onClose: () => void) {
  // Read once, before the first item takes the focus: an effect run twice (React's strict mode in
  // development) would read the item itself the second time.
  const [before] = useState(() => document.activeElement);
  useEffect(() => {
    area.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [area]);
  useEffect(() => {
    const pressOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Node && area.current?.contains(event.target))) onClose();
    };
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Taken: the same key on the window ends a measure, or closes the chosen pin.
      event.preventDefault();
      onClose();
      if (before instanceof HTMLElement) before.focus();
    };
    // Capture: a marker or the map stopping the press must not keep the menu open.
    document.addEventListener("pointerdown", pressOutside, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", pressOutside, true);
      document.removeEventListener("keydown", escape);
    };
  }, [area, before, onClose]);
}
