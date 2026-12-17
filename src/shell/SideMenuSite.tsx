import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";

export function SideMenuSite({ narrow }: { narrow: boolean }) {
  return (
    <div className="side-menu-site" title={narrow ? text.map.title : undefined}>
      <span className="side-menu-site-icon">
        <Icon name="place" />
      </span>
      <span className="side-menu-label">
        <span className="side-menu-site-name">{text.map.title}</span>
      </span>
    </div>
  );
}
