import { useLayoutEffect, useRef, useState } from "react";
import { menuPosition } from "../lib/menu-position";
import "../ui/menu.css";
import { stepFocus, useMenuFocus, type MenuItem } from "../ui/menu-focus";
import "./map-menu.css";

type Props = {
  at: { x: number; y: number };
  items: readonly MenuItem[];
  label: string;
  onClose: () => void;
};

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
      onKeyDown={stepFocus}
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
