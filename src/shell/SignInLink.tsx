import { text } from "../i18n/text";
import { SCREEN_PATHS, signInAddress, type Screen } from "../lib/routes";
import { Link } from "../links/Link";
import { Icon } from "../ui/Icon";

const ACCOUNT_PAGES: ReadonlySet<Screen | null> = new Set<Screen>([
  "signIn",
  "signUp",
  "forgotPassword",
]);

/**
 * « Se connecter » in the header: the sign-in page, then back to the page it was pressed on. From another account
 * page the way back stays the one already chosen. Below 768 px a person stands for it, which keeps the name.
 */
export function SignInLink({ screen }: { screen: Screen | null }) {
  const href = ACCOUNT_PAGES.has(screen)
    ? SCREEN_PATHS.signIn + window.location.search
    : signInAddress(window.location.pathname);
  return (
    <Link href={href} className="account-button button-secondary" current={screen === "signIn"}>
      <Icon name="person" className="account-person" />
      <span className="account-sign-in">{text.auth.signIn}</span>
    </Link>
  );
}
