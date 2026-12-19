import { useEffect, type RefObject } from "react";
import { setExpanded } from "./useSideMenu";

/** While the menu lies over the page, Escape or a press outside closes it and gives the focus back to its button. */
export function useCloseMenuOver(
  over: boolean,
  menu: RefObject<HTMLElement | null>,
  toggle: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!over) return;
    const pressOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && menu.current?.contains(event.target)) return;
      setExpanded(false);
      // Once the press has moved the focus: a field or a button pressed keeps it, the page's ground or the map does not.
      setTimeout(() => {
        const focused = document.activeElement;
        if (focused === document.body || focused instanceof HTMLCanvasElement) {
          toggle.current?.focus();
        }
      });
    };
    const escape = (event: KeyboardEvent) => {
      // An open list, the languages or the themes, takes the first Escape. `:is` forgives browsers without `:open`.
      if (event.key !== "Escape") return;
      if (document.querySelector(":is(:popover-open, select:open)")) return;
      // The same key on the window ends a measure.
      event.stopPropagation();
      setExpanded(false);
      toggle.current?.focus();
    };
    // Capture: a marker or the map stopping the press must not keep the menu open.
    document.addEventListener("pointerdown", pressOutside, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", pressOutside, true);
      document.removeEventListener("keydown", escape);
    };
  }, [over, menu, toggle]);
}
