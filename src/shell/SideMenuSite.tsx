import { fr } from "../i18n/fr";
import { Icon } from "../ui/Icon";

export function SideMenuSite({ narrow }: { narrow: boolean }) {
  return (
    <div className="side-menu-site" title={narrow ? fr.map.title : undefined}>
      <span className="side-menu-site-icon">
        <Icon name="place" />
      </span>
      <span className="side-menu-label">
        <span className="side-menu-site-name">{fr.map.title}</span>
      </span>
    </div>
  );
}
