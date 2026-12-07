import { fr } from "../i18n/fr";
import { SCREEN_PATHS, type Screen } from "../lib/routes";
import { Link } from "../links/Link";

// The home page is not drawn yet: Accueil joins these links with it.
const TARGETS = ["contact", "about"] as const;

/** The site's pages beside the map: from 768 px in the header. */
export function MainNav({ screen }: { screen: Screen | null }) {
  return (
    <nav className="main-nav" aria-label={fr.nav.label}>
      {TARGETS.map((target) => (
        <Link
          key={target}
          href={SCREEN_PATHS[target]}
          className="main-nav-link"
          current={screen === target}
        >
          {fr.screens.titles[target]}
        </Link>
      ))}
    </nav>
  );
}
