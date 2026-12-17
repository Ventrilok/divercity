import { text } from "../i18n/text";
import { initials } from "../lib/initials";
import { SCREEN_PATHS, type Screen } from "../lib/routes";
import { Link } from "../links/Link";

type ProfileLinkProps = { screen: Screen | null; displayName: string | null };

/** The header's way to the profile of a signed-in diver: the pseudonym, behind its initials on a phone. */
export function ProfileLink({ screen, displayName }: ProfileLinkProps) {
  // Until the pseudonym is read, or if it cannot be, the link still has a name.
  const label = displayName ?? text.account.title;
  return (
    <Link
      href={SCREEN_PATHS.profile}
      className="account-button"
      title={label}
      data-initials={initials(displayName)}
      current={screen === "profile"}
    >
      <span className="account-name">{label}</span>
    </Link>
  );
}
