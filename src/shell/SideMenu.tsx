import { text } from "../i18n/text";
import { HOW_IT_WORKS_ANCHOR, SCREEN_PATHS, type Screen } from "../lib/routes";
import { Icon } from "../ui/Icon";
import "./side-menu.css";
import "./side-menu-narrow.css";
import { SideMenuEntry } from "./SideMenuEntry";
import { SideMenuSite } from "./SideMenuSite";
import { useMenuExpanded } from "./useMenuExpanded";

type SideMenuProps = { screen: Screen | null; pinCount: number | null };

/** From 768 px, beside every page: the site, its screens and how to contribute. */
export function SideMenu({ screen, pinCount }: SideMenuProps) {
  const [expanded, setExpanded] = useMenuExpanded();
  const toggle = expanded ? text.menu.collapse : text.menu.expand;
  const narrow = !expanded;
  return (
    <nav className="side-menu" aria-label={text.menu.label} data-expanded={expanded}>
      <SideMenuSite narrow={narrow} />
      <ul className="side-menu-list">
        <SideMenuEntry
          href={SCREEN_PATHS.map}
          icon="map"
          label={text.menu.map}
          current={screen === "map"}
          narrow={narrow}
        />
        <SideMenuEntry
          href={SCREEN_PATHS.pins}
          icon="list"
          label={text.screens.titles.pins}
          current={screen === "pins"}
          count={pinCount}
          narrow={narrow}
        />
      </ul>
      <ul className="side-menu-list side-menu-foot">
        <SideMenuEntry
          href={`${SCREEN_PATHS.about}#${HOW_IT_WORKS_ANCHOR}`}
          icon="help"
          label={text.menu.howToContribute}
          narrow={narrow}
        />
        <li>
          <button
            type="button"
            className="side-menu-entry side-menu-toggle"
            title={narrow ? toggle : undefined}
            onClick={() => setExpanded(!expanded)}
          >
            <Icon name={expanded ? "collapse" : "expand"} />
            <span className="side-menu-label">{toggle}</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
