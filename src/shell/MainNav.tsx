import { text } from "../i18n/text";
import { SCREEN_PATHS, type Screen } from "../lib/routes";
import { Link } from "../links/Link";

// The home page is not drawn yet: Accueil joins these links with it.
const TARGETS = ["contact", "about"] as const;

/** The site's pages beside the map: below 768 px, in the ☰ menu. */
export function MainNav({ screen }: { screen: Screen | null }) {
  return (
    <nav className="main-nav" aria-label={text.nav.label}>
      {TARGETS.map((target) => (
        <Link
          key={target}
          href={SCREEN_PATHS[target]}
          className="main-nav-link"
          current={screen === target}
        >
          {text.screens.titles[target]}
        </Link>
      ))}
    </nav>
  );
}
