import { fr } from "../i18n/fr";
import { SCREEN_PATHS, type Screen } from "../lib/routes";
import "./side-menu.css";
import { SideMenuEntry } from "./SideMenuEntry";
import { SideMenuSite } from "./SideMenuSite";

type SideMenuProps = { screen: Screen | null; pinCount: number | null };

/** From 1200 px, beside the map and the pins: the site, its screens and how to contribute. */
export function SideMenu({ screen, pinCount }: SideMenuProps) {
  return (
    <nav className="side-menu" aria-label={fr.menu.label}>
      <SideMenuSite />
      <ul className="side-menu-list">
        <SideMenuEntry
          href={SCREEN_PATHS.map}
          icon="map"
          label={fr.menu.map}
          current={screen === "map"}
        />
        <SideMenuEntry
          href={SCREEN_PATHS.pins}
          icon="list"
          label={fr.screens.titles.pins}
          current={screen === "pins"}
          count={pinCount}
        />
      </ul>
      <ul className="side-menu-list side-menu-foot">
        <SideMenuEntry
          href={`${SCREEN_PATHS.about}#comment-ca-marche`}
          icon="help"
          label={fr.menu.howToContribute}
        />
      </ul>
    </nav>
  );
}
