import { text } from "../i18n/text";
import { SCREEN_PATHS, type Screen } from "../lib/routes";
import { Link } from "../links/Link";
import { Icon } from "../ui/Icon";
import type { IconName } from "../ui/icon-paths";
import "./tab-bar.css";

type TabBarProps = { screen: Screen | null; pinCount: number | null };

type Tab = { target: Screen; icon: IconName; label: string; count?: number | null };

/** Below 768 px, the side menu becomes these tabs. « Moi » opens the profile until « Mes contributions » exists. */
export function TabBar({ screen, pinCount }: TabBarProps) {
  const tabs: Tab[] = [
    { target: "map", icon: "map", label: text.menu.map },
    { target: "pins", icon: "list", label: text.screens.titles.pins, count: pinCount },
    { target: "profile", icon: "person", label: text.menu.me },
  ];
  return (
    <nav className="tab-bar" aria-label={text.menu.label}>
      {tabs.map((tab) => (
        <Link
          key={tab.target}
          href={SCREEN_PATHS[tab.target]}
          className="tab-bar-entry"
          current={screen === tab.target}
        >
          <span className="tab-bar-icon">
            <Icon name={tab.icon} />
          </span>
          {tab.label}
          {tab.count != null && <span className="tab-bar-count">{tab.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
