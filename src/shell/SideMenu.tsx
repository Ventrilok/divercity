import { useRef, type MouseEvent, type RefObject } from "react";
import { text } from "../i18n/text";
import { HOW_IT_WORKS_ANCHOR, SCREEN_PATHS, type Screen } from "../lib/routes";
import { Icon } from "../ui/Icon";
import "./side-menu.css";
import "./side-menu-narrow.css";
import { SideMenuEntry } from "./SideMenuEntry";
import { SideMenuSite } from "./SideMenuSite";
import { useCloseMenuOver } from "./useCloseMenuOver";
import { useSideMenu } from "./useSideMenu";

type SideMenuProps = { screen: Screen | null; pinCount: number | null };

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

/** From 768 px, beside every page: the site, its screens and how to contribute. Below 1200 px it opens over the page. */
export function SideMenu({ screen, pinCount }: SideMenuProps) {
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
      <SideMenuSite narrow={!expanded} />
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
      <ul className="side-menu-list side-menu-foot">
        <SideMenuEntry
          href={`${SCREEN_PATHS.about}#${HOW_IT_WORKS_ANCHOR}`}
          icon="help"
          label={text.menu.howToContribute}
        />
        <SideMenuToggle
          button={toggle}
          expanded={expanded}
          onPress={() => setExpanded(!expanded)}
        />
      </ul>
    </nav>
  );
}
