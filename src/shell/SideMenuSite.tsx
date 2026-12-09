import { fr } from "../i18n/fr";
import { Icon } from "../ui/Icon";

// One site for now: a card, not yet a picker.
export function SideMenuSite({ narrow }: { narrow: boolean }) {
  return (
    <div className="side-menu-site" title={narrow ? fr.site.name : undefined}>
      <span className="side-menu-site-icon">
        <Icon name="place" />
      </span>
      <span className="side-menu-label">
        <span className="side-menu-site-name">{fr.site.name}</span>
        <span className="side-menu-site-lake">{fr.site.lake}</span>
      </span>
    </div>
  );
}
