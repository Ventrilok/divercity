import { fr } from "../i18n/fr";
import { SCREEN_PATHS, type Screen } from "../lib/routes";
import { Link } from "../links/Link";
import { Icon } from "../ui/Icon";

/** « Se connecter » in the header, a link to the sign-in page. Below 768 px a person stands for it, which keeps the name. */
export function SignInLink({ screen }: { screen: Screen | null }) {
  return (
    <Link
      href={SCREEN_PATHS.signIn}
      className="account-button button-secondary"
      current={screen === "signIn"}
    >
      <Icon name="person" className="account-person" />
      <span className="account-sign-in">{fr.auth.signIn}</span>
    </Link>
  );
}
