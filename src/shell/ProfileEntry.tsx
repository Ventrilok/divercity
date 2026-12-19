import { text } from "../i18n/text";
import { initials } from "../lib/initials";
import { SCREEN_PATHS, type Screen } from "../lib/routes";
import { Link } from "../links/Link";

type ProfileEntryProps = { screen: Screen | null; narrow: boolean; displayName: string | null };

/** The menu's way to the profile: the pseudonym behind its initials, or the initials alone in the narrow menu. */
export function ProfileEntry({ screen, narrow, displayName }: ProfileEntryProps) {
  // Until the pseudonym is read, or if it cannot be, the link still has a name.
  const label = displayName ?? text.account.title;
  return (
    <li>
      <Link
        href={SCREEN_PATHS.profile}
        className="side-menu-entry side-menu-profile"
        // A long pseudonym is cut; the narrow menu already shows the whole of it beside the disc.
        title={narrow ? undefined : label}
        data-initials={initials(displayName)}
        current={screen === "profile"}
      >
        <span className="side-menu-label">{label}</span>
      </Link>
    </li>
  );
}
