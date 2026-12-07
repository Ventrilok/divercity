import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { menuPosition } from "../lib/menu-position";
import "./map-menu.css";

export type MenuItem = { label: string; onChoose: () => void };

type Props = {
  at: { x: number; y: number };
  items: readonly MenuItem[];
  label: string;
  onClose: () => void;
};

const STEPS: Partial<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

/** Moves the focus `step` items on, wrapping round at both ends. */
function moveFocus(menu: HTMLElement, step: number) {
  const items = [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')];
  const index = items.findIndex((item) => item === document.activeElement);
  items[(index + step + items.length) % items.length]?.focus();
}

/**
 * Focus on the first item while the menu is open. A press anywhere outside closes it, and still does what it
 * does; Escape closes it and gives the focus back to where it was.
 */
function useMenuFocus(menu: RefObject<HTMLDivElement | null>, onClose: () => void) {
  // Read once, before the first item takes the focus: an effect run twice (React's strict mode in
  // development) would read the item itself the second time.
  const [before] = useState(() => document.activeElement);
  useEffect(() => {
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [menu]);
  useEffect(() => {
    const pressOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Node && menu.current?.contains(event.target))) onClose();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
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
  }, [menu, before, onClose]);
}

/** The actions on a point, drawn where it was asked and turned left or up to stay inside the map, clear of the credit. */
export function MapMenu({ at, items, label, onClose }: Props) {
  const menu = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: at.x, top: at.y });
  useMenuFocus(menu, onClose);
  // Its size is known once drawn: it moves before the screen shows it.
  useLayoutEffect(() => {
    const element = menu.current;
    const map = element?.offsetParent;
    if (!element || !map) return;
    const size = { width: element.offsetWidth, height: element.offsetHeight };
    // The swisstopo credit along the bottom stays in view: the room ends where the bottom controls start.
    const credit = map.querySelector<HTMLElement>(".maplibregl-ctrl-bottom-right");
    const room = { width: map.clientWidth, height: credit?.offsetTop ?? map.clientHeight };
    setPosition(menuPosition(at, size, room));
  }, [at]);

  return (
    <div
      ref={menu}
      role="menu"
      aria-label={label}
      className="map-menu"
      style={position}
      onKeyDown={(event) => {
        const step = STEPS[event.key];
        if (step === undefined || !menu.current) return;
        event.preventDefault();
        moveFocus(menu.current, step);
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          role="menuitem"
          className="map-menu-item"
          onClick={() => {
            onClose();
            item.onChoose();
          }}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
