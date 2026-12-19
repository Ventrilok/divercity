import { Link } from "../links/Link";
import { Icon } from "../ui/Icon";
import type { IconName } from "../ui/icon-paths";

type SideMenuEntryProps = {
  href: string;
  icon: IconName;
  label: string;
  current?: boolean;
  count?: number | null;
};

// In the narrow menu the label shows under the mouse or the keyboard only, but stays for screen readers.
export function SideMenuEntry({ href, icon, label, current, count }: SideMenuEntryProps) {
  return (
    <li>
      <Link href={href} className="side-menu-entry" current={current}>
        <Icon name={icon} />
        <span className="side-menu-label">{label}</span>
        {count != null && <span className="side-menu-count">{count}</span>}
      </Link>
    </li>
  );
}
