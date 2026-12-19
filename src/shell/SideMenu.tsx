import { useRef, type MouseEvent, type RefObject } from "react";
import { text } from "../i18n/text";
import { SCREEN_PATHS } from "../lib/routes";
import { Icon } from "../ui/Icon";
import { MenuMore, type MenuMoreProps } from "./MenuMore";
import "./side-menu.css";
import "./side-menu-narrow.css";
import { SideMenuEntry } from "./SideMenuEntry";
import { useCloseMenuOver } from "./useCloseMenuOver";
import { useSideMenu } from "./useSideMenu";

type SideMenuProps = Omit<MenuMoreProps, "narrow"> & { pinCount: number | null };

type SideMenuToggleProps = {
  button: RefObject<HTMLButtonElement | null>;
  expanded: boolean;
  onPress: () => void;
};

function SideMenuToggle({ button, expanded, onPress }: SideMenuToggleProps) {
  return (
    <li>
      <button
        ref={button}
        type="button"
        className="side-menu-entry side-menu-toggle"
        onClick={() => {
          // Safari does not focus the button it presses.
          button.current?.focus();
          onPress();
        }}
      >
        <Icon name={expanded ? "collapse" : "expand"} />
        <span className="side-menu-label">{expanded ? text.menu.collapse : text.menu.expand}</span>
      </button>
    </li>
  );
}

/** From 768 px, beside every page: the map, the pins and all the rest. Below 1200 px it opens over the page. */
export function SideMenu({ pinCount, ...more }: SideMenuProps) {
  const { screen } = more;
  const { expanded, over, setExpanded } = useSideMenu();
  const menu = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useCloseMenuOver(over, menu, toggle);
  // A link followed in place, not one opened in a tab. The page it opens takes the focus.
  const closeOnPage = (event: MouseEvent) => {
    if (over && event.defaultPrevented) setExpanded(false);
  };
  return (
    <nav
      ref={menu}
      className="side-menu"
      aria-label={text.menu.label}
      data-expanded={expanded}
      data-over={over}
      onClick={closeOnPage}
    >
      <ul className="side-menu-list">
        <SideMenuEntry
          href={SCREEN_PATHS.map}
          icon="map"
          label={text.menu.map}
          current={screen === "map"}
        />
        <SideMenuEntry
          href={SCREEN_PATHS.pins}
          icon="list"
          label={text.screens.titles.pins}
          current={screen === "pins"}
          count={pinCount}
        />
      </ul>
      <div className="side-menu-foot">
        <MenuMore {...more} narrow={!expanded} />
        <ul className="side-menu-list">
          <SideMenuToggle
            button={toggle}
            expanded={expanded}
            onPress={() => setExpanded(!expanded)}
          />
        </ul>
      </div>
    </nav>
  );
}
