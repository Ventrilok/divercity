import { Link } from "../links/Link";
import { Icon } from "../ui/Icon";
import type { IconName } from "../ui/icon-paths";

type SideMenuEntryProps = {
  href: string;
  icon: IconName;
  label: string;
  current?: boolean;
  count?: number | null;
  /** Narrow, the label shows as a tooltip. */
  narrow: boolean;
};

// Narrow, the label is hidden but stays for screen readers.
export function SideMenuEntry({ href, icon, label, current, count, narrow }: SideMenuEntryProps) {
  return (
    <li>
      <Link
        href={href}
        className="side-menu-entry"
        current={current}
        title={narrow ? label : undefined}
      >
        <Icon name={icon} />
        <span className="side-menu-label">{label}</span>
        {count != null && <span className="side-menu-count">{count}</span>}
      </Link>
    </li>
  );
}
