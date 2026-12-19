import type { MouseEvent } from "react";
import { text } from "../i18n/text";
import { SCREEN_PATHS, type Screen } from "../lib/routes";
import { Link } from "../links/Link";
import { Icon } from "../ui/Icon";
import type { IconName } from "../ui/icon-paths";
import type { MenuMoreProps } from "./MenuMore";
import { MenuTab } from "./MenuTab";
import "./tab-bar.css";

type TabBarProps = Omit<MenuMoreProps, "narrow"> & { pinCount: number | null };

type Tab = { target: Screen; icon: IconName; label: string; count?: number | null };

// A press on the dimmed page, or on the panel's own ground, would take the focus from the button that opened the menu
// or the languages.
function keepFocus(event: MouseEvent) {
  if (event.target instanceof Element && event.target.matches(".tab-bar, .menu-panel")) {
    event.preventDefault();
  }
}

/** Below 768 px, the side menu becomes these tabs: the map, the pins, and all the rest under « Menu ». */
export function TabBar({ pinCount, ...more }: TabBarProps) {
  const tabs: Tab[] = [
    { target: "map", icon: "map", label: text.menu.map },
    { target: "pins", icon: "list", label: text.screens.titles.pins, count: pinCount },
  ];
  return (
    <nav className="tab-bar" aria-label={text.menu.label} onMouseDown={keepFocus}>
      {tabs.map((tab) => (
        <Link
          key={tab.target}
          href={SCREEN_PATHS[tab.target]}
          className="tab-bar-entry"
          current={more.screen === tab.target}
        >
          <span className="tab-bar-icon">
            <Icon name={tab.icon} />
          </span>
          {tab.label}
          {tab.count != null && <span className="tab-bar-count">{tab.count}</span>}
        </Link>
      ))}
      <MenuTab {...more} />
    </nav>
  );
}
